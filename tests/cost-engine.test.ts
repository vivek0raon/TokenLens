import { describe, expect, it } from "vitest";
import {
  computeStandardMonthlyCost,
  optimizeWorkload,
  optimizeWorkloadLine,
} from "@/lib/cost-engine";
import { getModelById } from "@/lib/models";
import type { WorkloadLine } from "@/lib/types";

describe("cost-engine", () => {
  it("calculates exact current monthly cost from per-token rates", () => {
    const gpt4o = getModelById("gpt-4o")!;
    const cost = computeStandardMonthlyCost(
      {
        requestsPerMonth: 100_000,
        avgInputTokens: 1_000,
        avgOutputTokens: 500,
      },
      gpt4o
    );
    // 100M input tokens * $2.50 + 50M output tokens * $10.00 = $250 + $500 = $750
    expect(cost).toBeCloseTo(750, 6);
  });

  it("respects qualityRequirement when recommending a model downgrade", () => {
    const baseLine: WorkloadLine = {
      id: "line-1",
      label: "Support bot",
      provider: "openai",
      modelId: "gpt-4o",
      requestsPerMonth: 40_000,
      avgInputTokens: 1_500,
      avgOutputTokens: 300,
      taskType: "chat",
      qualityRequirement: "must_stay_frontier",
      repeatedPrefixPct: 0,
      batchablePct: 0,
    };

    const frontierRes = optimizeWorkloadLine(baseLine);
    expect(frontierRes.recommendedModel.taskTiers.chat).toBe("frontier");

    const goodEnoughRes = optimizeWorkloadLine({
      ...baseLine,
      qualityRequirement: "good_enough",
    });
    expect(["strong", "frontier"]).toContain(
      goodEnoughRes.recommendedModel.taskTiers.chat
    );
    expect(goodEnoughRes.optimisedListMonthlyCost).toBeLessThanOrEqual(
      frontierRes.optimisedListMonthlyCost
    );

    const cheapestRes = optimizeWorkloadLine({
      ...baseLine,
      qualityRequirement: "cheapest_that_works",
    });
    expect(cheapestRes.recommendedModel.id).toBe("llama-3.1-8b-instant");
  });

  it("proves levers do not double-count and dollars conserve exactly", () => {
    const line: WorkloadLine = {
      id: "line-double-count",
      label: "Heavy frontier workload",
      provider: "anthropic",
      modelId: "claude-opus-5.5",
      requestsPerMonth: 200_000,
      avgInputTokens: 2_000,
      avgOutputTokens: 400,
      taskType: "classification_extraction",
      qualityRequirement: "good_enough",
      repeatedPrefixPct: 80,
      batchablePct: 50,
    };

    const result = optimizeWorkloadLine(line);

    // 1. Exact conservation of dollars:
    const sumOfLeversPlusFinal =
      result.finalMeterlineMonthlyCost +
      result.downgradeSavings +
      result.cachingSavings +
      result.batchSavings +
      result.routingSavings +
      result.committedSavings;

    expect(sumOfLeversPlusFinal).toBeCloseTo(result.currentMonthlyCost, 6);

    // 2. Caching must be evaluated on the recommendedModel, NOT Claude Opus:
    // If caching were wrongly evaluated on Claude Opus (400M * 0.8 = 320M prefix tokens @ ~$3.80/1M saved),
    // cachingSavings would be > $1,000/mo. On the recommended model it must be far smaller.
    expect(result.cachingSavings).toBeLessThan(100);
    expect(result.totalMonthlySavings).toBeLessThan(result.currentMonthlyCost);
  });

  it("applies caching and batch savings only when supported by the recommended model", () => {
    const groqLine: WorkloadLine = {
      id: "line-groq",
      label: "Groq classifier",
      provider: "groq",
      modelId: "llama-3.1-8b-instant",
      requestsPerMonth: 1_000_000,
      avgInputTokens: 500,
      avgOutputTokens: 50,
      taskType: "classification_extraction",
      qualityRequirement: "cheapest_that_works",
      repeatedPrefixPct: 70,
      batchablePct: 90,
    };

    const res = optimizeWorkloadLine(groqLine);
    expect(res.downgradeSavings).toBe(0);
    expect(res.cachingSavings).toBe(0);
    expect(res.batchSavings).toBe(0);
    expect(res.routingSavings).toBe(0);
    expect(res.committedSavings).toBeCloseTo(res.currentMonthlyCost * 0.2, 6);
  });

  it("aggregates multi-line workloads and computes annual savings", () => {
    const lines: WorkloadLine[] = [
      {
        id: "1",
        label: "Chat",
        provider: "openai",
        modelId: "gpt-4o",
        requestsPerMonth: 50_000,
        avgInputTokens: 1_200,
        avgOutputTokens: 300,
        taskType: "chat",
        qualityRequirement: "good_enough",
        repeatedPrefixPct: 50,
        batchablePct: 0,
      },
      {
        id: "2",
        label: "Nightly tagging",
        provider: "openai",
        modelId: "gpt-4o",
        requestsPerMonth: 200_000,
        avgInputTokens: 600,
        avgOutputTokens: 40,
        taskType: "classification_extraction",
        qualityRequirement: "cheapest_that_works",
        repeatedPrefixPct: 20,
        batchablePct: 100,
      },
    ];

    const summary = optimizeWorkload(lines);
    expect(summary.lines).toHaveLength(2);
    expect(summary.totalAnnualSavings).toBeCloseTo(
      summary.totalMonthlySavings * 12,
      6
    );
    expect(
      summary.leverTotals.downgrade +
        summary.leverTotals.caching +
        summary.leverTotals.batch +
        summary.leverTotals.routing +
        summary.leverTotals.committed
    ).toBeCloseTo(summary.totalMonthlySavings, 6);
  });
});
