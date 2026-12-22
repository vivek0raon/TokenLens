import { MODELS, getModelById } from "./models";
import type {
  LineOptimizationResult,
  ModelOptionComparison,
  ModelSpec,
  OptimizationSummary,
  QualityRequirement,
  QualityTier,
  TaskType,
  WorkloadLine,
} from "./types";

/**
 * Meterline committed-use capacity discount (flat 20% off optimised list price).
 */
export const METERLINE_COMMITTED_DISCOUNT = 0.2;

/**
 * Assumed cache hit rate on repeated prompt prefixes (90% reads, 10% writes/misses).
 */
const CACHE_HIT_RATE = 0.9;

/**
 * Assumed share of easy requests that a routing gateway can offload to an economy model
 * when the primary recommended model is not already an economy model.
 */
const ROUTING_SPLIT_BY_TASK: Record<TaskType, number> = {
  chat: 0.35,
  classification_extraction: 0.35,
  rag_qa: 0.35,
  summarisation: 0.2,
  code_generation: 0.2,
  agentic_multistep: 0.2,
};

const TIER_RANK: Record<QualityTier, number> = {
  economy: 1,
  strong: 2,
  frontier: 3,
};

export function minRequiredTier(req: QualityRequirement): QualityTier {
  switch (req) {
    case "must_stay_frontier":
      return "frontier";
    case "good_enough":
      return "strong";
    case "cheapest_that_works":
      return "economy";
  }
}

export function meetsQualityRequirement(
  model: ModelSpec,
  taskType: TaskType,
  req: QualityRequirement
): boolean {
  const modelRank = TIER_RANK[model.taskTiers[taskType]];
  const requiredRank = TIER_RANK[minRequiredTier(req)];
  return modelRank >= requiredRank;
}

export function computeStandardMonthlyCost(
  line: Pick<WorkloadLine, "requestsPerMonth" | "avgInputTokens" | "avgOutputTokens">,
  model: ModelSpec
): number {
  const inputM = (line.requestsPerMonth * line.avgInputTokens) / 1_000_000;
  const outputM = (line.requestsPerMonth * line.avgOutputTokens) / 1_000_000;
  return inputM * model.inputPer1M + outputM * model.outputPer1M;
}

export function computeCachingSavings(
  line: Pick<
    WorkloadLine,
    "requestsPerMonth" | "avgInputTokens" | "repeatedPrefixPct"
  >,
  model: ModelSpec
): number {
  if (model.cachedInputPer1M === null || line.repeatedPrefixPct <= 0) {
    return 0;
  }
  const clampedPrefix = Math.min(100, Math.max(0, line.repeatedPrefixPct)) / 100;
  const prefixTokensM =
    (line.requestsPerMonth * line.avgInputTokens * clampedPrefix) / 1_000_000;

  const standardPrefixCost = prefixTokensM * model.inputPer1M;
  const cachedPrefixCost =
    prefixTokensM *
    (CACHE_HIT_RATE * model.cachedInputPer1M +
      (1 - CACHE_HIT_RATE) * model.inputPer1M * model.cacheWriteMultiplier);

  return Math.max(0, standardPrefixCost - cachedPrefixCost);
}

export function computeBatchSavings(
  costAfterCaching: number,
  batchablePct: number,
  model: ModelSpec
): number {
  if (model.batchDiscount <= 0 || batchablePct <= 0 || costAfterCaching <= 0) {
    return 0;
  }
  const clampedBatch = Math.min(100, Math.max(0, batchablePct)) / 100;
  return costAfterCaching * clampedBatch * model.batchDiscount;
}

function getCheapestEconomyModelForTask(taskType: TaskType, line: WorkloadLine): ModelSpec {
  const candidates = MODELS.filter(
    (m) => m.taskTiers[taskType] === "economy" || m.modelClass === "smallest"
  );
  let best = candidates[0] ?? MODELS[0];
  let bestCost = computeStandardMonthlyCost(line, best);
  for (const candidate of candidates) {
    const cost = computeStandardMonthlyCost(line, candidate);
    if (cost < bestCost) {
      best = candidate;
      bestCost = cost;
    }
  }
  return best;
}

/**
 * Deterministic cost optimization for a single workload line.
 *
 * Strict lever order (no double-counting):
 * 1. Model Downgrade (evaluated against currentModel)
 * 2. Prompt Caching (evaluated on recommendedModel)
 * 3. Batch Pricing (evaluated on post-caching cost of recommendedModel)
 * 4. Complexity Routing (evaluated on post-batch cost of recommendedModel -> economy model)
 * 5. Meterline Committed Capacity (flat 20% off post-routing list cost)
 */
export function optimizeWorkloadLine(line: WorkloadLine): LineOptimizationResult {
  const currentModel = getModelById(line.modelId) ?? MODELS[0];
  const currentMonthlyCost = computeStandardMonthlyCost(line, currentModel);

  // 1. Model Downgrade
  const eligibleModels = MODELS.filter((m) =>
    meetsQualityRequirement(m, line.taskType, line.qualityRequirement)
  );
  const sortedEligible = [...eligibleModels].sort(
    (a, b) => computeStandardMonthlyCost(line, a) - computeStandardMonthlyCost(line, b)
  );

  const cheapestEligible = sortedEligible[0] ?? currentModel;
  const cheapestEligibleCost = computeStandardMonthlyCost(line, cheapestEligible);

  const recommendedModel =
    cheapestEligibleCost < currentMonthlyCost ? cheapestEligible : currentModel;
  const costAfterDowngrade = Math.min(currentMonthlyCost, cheapestEligibleCost);
  const downgradeSavings = Math.max(0, currentMonthlyCost - costAfterDowngrade);

  // 2. Prompt Caching (on recommendedModel, NOT currentModel)
  const cachingSavings = computeCachingSavings(line, recommendedModel);
  const costAfterCaching = Math.max(0, costAfterDowngrade - cachingSavings);

  // 3. Batch Pricing (on post-caching cost of recommendedModel)
  const batchSavings = computeBatchSavings(
    costAfterCaching,
    line.batchablePct,
    recommendedModel
  );
  const costAfterBatch = Math.max(0, costAfterCaching - batchSavings);

  // 4. Complexity Routing (only if recommendedModel is not already an economy/smallest model)
  let routingSavings = 0;
  let routingAssumedSplitPct = 0;
  let routingReason =
    "Workload is already on an economy-tier model; no additional routing split applied.";

  const canRoute =
    line.qualityRequirement !== "cheapest_that_works" &&
    recommendedModel.modelClass !== "smallest";

  if (canRoute && costAfterBatch > 0) {
    const economyModel = getCheapestEconomyModelForTask(line.taskType, line);
    const econStd = computeStandardMonthlyCost(line, economyModel);
    const econCache = computeCachingSavings(line, economyModel);
    const econAfterCache = Math.max(0, econStd - econCache);
    const econBatch = computeBatchSavings(econAfterCache, line.batchablePct, economyModel);
    const econPostBatch = Math.max(0, econAfterCache - econBatch);

    if (econPostBatch < costAfterBatch) {
      const split = ROUTING_SPLIT_BY_TASK[line.taskType];
      routingAssumedSplitPct = Math.round(split * 100);
      routingSavings = (costAfterBatch - econPostBatch) * split;
      routingReason = `Route ${routingAssumedSplitPct}% of straightforward requests to ${economyModel.name} while keeping ${100 - routingAssumedSplitPct}% on ${recommendedModel.name}.`;
    }
  }

  const optimisedListMonthlyCost = Math.max(0, costAfterBatch - routingSavings);

  // 5. Committed Capacity (flat 20% off optimised list cost)
  const committedSavings = optimisedListMonthlyCost * METERLINE_COMMITTED_DISCOUNT;
  const finalMeterlineMonthlyCost = Math.max(
    0,
    optimisedListMonthlyCost - committedSavings
  );
  const totalMonthlySavings = Math.max(
    0,
    currentMonthlyCost - finalMeterlineMonthlyCost
  );

  // Top-3 model options comparison
  const topCandidates = sortedEligible.slice(0, 3);
  if (!topCandidates.some((m) => m.id === recommendedModel.id)) {
    topCandidates.unshift(recommendedModel);
  }
  const topOptions: ModelOptionComparison[] = topCandidates.slice(0, 3).map((m) => {
    const std = computeStandardMonthlyCost(line, m);
    const cache = computeCachingSavings(line, m);
    const batch = computeBatchSavings(Math.max(0, std - cache), line.batchablePct, m);
    return {
      model: m,
      monthlyCostStandard: std,
      monthlyCostOptimised: Math.max(0, std - cache - batch),
      qualityTier: m.taskTiers[line.taskType],
      tradeOff: m.benchmarkNote,
      isRecommended: m.id === recommendedModel.id,
    };
  });

  // One-sentence human-readable reason
  const reasonParts: string[] = [];
  if (downgradeSavings > 0) {
    reasonParts.push(
      `Switch from ${currentModel.name} to ${recommendedModel.name} (${recommendedModel.taskTiers[line.taskType]} tier for this task)`
    );
  } else {
    reasonParts.push(`Keep ${recommendedModel.name} for quality requirements`);
  }
  if (cachingSavings > 0) {
    reasonParts.push(`enable prompt caching on the ${line.repeatedPrefixPct}% repeated prefix`);
  }
  if (batchSavings > 0) {
    reasonParts.push(`use 24h batch pricing for ${line.batchablePct}% of traffic`);
  }
  const reason = `${reasonParts.join(", ")}.`;

  return {
    lineId: line.id,
    label: line.label || `${currentModel.name} workload`,
    currentModel,
    recommendedModel,
    currentMonthlyCost,
    downgradeSavings,
    cachingSavings,
    batchSavings,
    routingSavings,
    committedSavings,
    optimisedListMonthlyCost,
    finalMeterlineMonthlyCost,
    totalMonthlySavings,
    routingAssumedSplitPct,
    routingReason,
    reason,
    topOptions,
  };
}

export function optimizeWorkload(lines: WorkloadLine[]): OptimizationSummary {
  const lineResults = lines.map(optimizeWorkloadLine);

  const currentMonthlySpend = lineResults.reduce(
    (sum, r) => sum + r.currentMonthlyCost,
    0
  );
  const optimisedListMonthlySpend = lineResults.reduce(
    (sum, r) => sum + r.optimisedListMonthlyCost,
    0
  );
  const finalMeterlineMonthlySpend = lineResults.reduce(
    (sum, r) => sum + r.finalMeterlineMonthlyCost,
    0
  );
  const totalMonthlySavings = Math.max(
    0,
    currentMonthlySpend - finalMeterlineMonthlySpend
  );
  const totalAnnualSavings = totalMonthlySavings * 12;
  const savingsPercent =
    currentMonthlySpend > 0
      ? (totalMonthlySavings / currentMonthlySpend) * 100
      : 0;

  const leverTotals = lineResults.reduce(
    (acc, r) => ({
      downgrade: acc.downgrade + r.downgradeSavings,
      caching: acc.caching + r.cachingSavings,
      batch: acc.batch + r.batchSavings,
      routing: acc.routing + r.routingSavings,
      committed: acc.committed + r.committedSavings,
    }),
    { downgrade: 0, caching: 0, batch: 0, routing: 0, committed: 0 }
  );

  return {
    currentMonthlySpend,
    optimisedListMonthlySpend,
    finalMeterlineMonthlySpend,
    totalMonthlySavings,
    totalAnnualSavings,
    savingsPercent,
    leverTotals,
    lines: lineResults,
  };
}
