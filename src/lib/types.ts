export type ProviderId =
  | "openai"
  | "anthropic"
  | "google"
  | "mistral"
  | "deepseek"
  | "groq";

export type ModelClassTier = "flagship" | "mid" | "smallest";

export type TaskType =
  | "chat"
  | "classification_extraction"
  | "summarisation"
  | "code_generation"
  | "rag_qa"
  | "agentic_multistep";

export type QualityRequirement =
  | "must_stay_frontier"
  | "good_enough"
  | "cheapest_that_works";

export type QualityTier = "frontier" | "strong" | "economy";

export interface ModelSpec {
  id: string;
  provider: ProviderId;
  name: string;
  modelClass: ModelClassTier;
  /** USD per 1M input tokens */
  inputPer1M: number;
  /** USD per 1M output tokens */
  outputPer1M: number;
  /** USD per 1M cached input read tokens, or null if prompt caching is not supported */
  cachedInputPer1M: number | null;
  /** Multiplier on standard input rate for cache writes (e.g. 1.25 for Anthropic, 1.0 otherwise) */
  cacheWriteMultiplier: number;
  /** Fractional discount for async 24h batch API (e.g. 0.5 = 50% off), 0 if unsupported */
  batchDiscount: number;
  /** Quality tier per task type, backed by MODEL_TIERS.md */
  taskTiers: Record<TaskType, QualityTier>;
  /** Short trade-off / benchmark note shown in top-3 options */
  benchmarkNote: string;
  /** Official pricing URL documented in PRICING_SOURCES.md */
  pricingUrl: string;
}

export interface WorkloadLine {
  id: string;
  label: string;
  provider: ProviderId;
  modelId: string;
  requestsPerMonth: number;
  avgInputTokens: number;
  avgOutputTokens: number;
  taskType: TaskType;
  qualityRequirement: QualityRequirement;
  /** 0 to 100 */
  repeatedPrefixPct: number;
  /** 0 to 100 */
  batchablePct: number;
  /** Optional list of field keys inferred by plain-English AI intake */
  inferredFields?: string[];
}

export interface ModelOptionComparison {
  model: ModelSpec;
  monthlyCostStandard: number;
  monthlyCostOptimised: number;
  qualityTier: QualityTier;
  tradeOff: string;
  isRecommended: boolean;
}

export interface LineOptimizationResult {
  lineId: string;
  label: string;
  currentModel: ModelSpec;
  recommendedModel: ModelSpec;
  currentMonthlyCost: number;
  downgradeSavings: number;
  cachingSavings: number;
  batchSavings: number;
  routingSavings: number;
  committedSavings: number;
  optimisedListMonthlyCost: number;
  finalMeterlineMonthlyCost: number;
  totalMonthlySavings: number;
  routingAssumedSplitPct: number;
  routingReason: string;
  reason: string;
  topOptions: ModelOptionComparison[];
}

export interface OptimizationSummary {
  currentMonthlySpend: number;
  optimisedListMonthlySpend: number;
  finalMeterlineMonthlySpend: number;
  totalMonthlySavings: number;
  totalAnnualSavings: number;
  savingsPercent: number;
  leverTotals: {
    downgrade: number;
    caching: number;
    batch: number;
    routing: number;
    committed: number;
  };
  lines: LineOptimizationResult[];
}
