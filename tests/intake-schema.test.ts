import { describe, expect, it } from "vitest";
import { validateAndNormalizeIntake } from "@/lib/intake-schema";

describe("intake-schema validation", () => {
  it("accepts valid structured LLM intake JSON and preserves inferredFields", () => {
    const raw = {
      lines: [
        {
          label: "Support bot",
          provider: "openai",
          modelId: "gpt-4o",
          requestsPerMonth: 40000,
          avgInputTokens: 1500,
          avgOutputTokens: 300,
          taskType: "chat",
          qualityRequirement: "good_enough",
          repeatedPrefixPct: 60,
          batchablePct: 0,
          inferredFields: ["avgInputTokens", "avgOutputTokens"],
        },
      ],
    };

    const result = validateAndNormalizeIntake(raw);
    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.lines).toHaveLength(1);
      expect(result.lines[0].modelId).toBe("gpt-4o");
      expect(result.lines[0].inferredFields).toContain("avgInputTokens");
    }
  });

  it("rejects malformed LLM output with missing or out-of-range fields", () => {
    const invalid = {
      lines: [
        {
          label: "",
          provider: "unknown-provider",
          modelId: "gpt-4o",
          requestsPerMonth: -50,
          avgInputTokens: 1000,
          avgOutputTokens: 200,
          taskType: "chat",
          qualityRequirement: "good_enough",
          repeatedPrefixPct: 150,
          batchablePct: 0,
        },
      ],
    };

    const result = validateAndNormalizeIntake(invalid);
    expect(result.ok).toBe(false);
  });

  it("falls back to provider flagship and marks modelId inferred when modelId is unknown", () => {
    const unknownModel = {
      lines: [
        {
          label: "Nightly classifier",
          provider: "anthropic",
          modelId: "claude-3-something-legacy",
          requestsPerMonth: 200000,
          avgInputTokens: 500,
          avgOutputTokens: 50,
          taskType: "classification_extraction",
          qualityRequirement: "cheapest_that_works",
          repeatedPrefixPct: 20,
          batchablePct: 100,
          inferredFields: [],
        },
      ],
    };

    const result = validateAndNormalizeIntake(unknownModel);
    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.lines[0].modelId).toBe("claude-opus-5.5");
      expect(result.lines[0].inferredFields).toContain("modelId");
    }
  });
});
