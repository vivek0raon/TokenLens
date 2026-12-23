import { z } from "zod";
import { MODELS, getModelById } from "./models";
import type { ProviderId, QualityRequirement, TaskType, WorkloadLine } from "./types";

export const ProviderIdSchema = z.enum([
  "openai",
  "anthropic",
  "google",
  "mistral",
  "deepseek",
  "groq",
]);

export const TaskTypeSchema = z.enum([
  "chat",
  "classification_extraction",
  "summarisation",
  "code_generation",
  "rag_qa",
  "agentic_multistep",
]);

export const QualityRequirementSchema = z.enum([
  "must_stay_frontier",
  "good_enough",
  "cheapest_that_works",
]);

export const ExtractedWorkloadLineSchema = z.object({
  label: z.string().min(1).max(120),
  provider: ProviderIdSchema,
  modelId: z.string().min(1),
  requestsPerMonth: z.number().int().min(1).max(1_000_000_000),
  avgInputTokens: z.number().int().min(1).max(2_000_000),
  avgOutputTokens: z.number().int().min(1).max(500_000),
  taskType: TaskTypeSchema,
  qualityRequirement: QualityRequirementSchema,
  repeatedPrefixPct: z.number().min(0).max(100),
  batchablePct: z.number().min(0).max(100),
  inferredFields: z.array(z.string()).default([]),
});

export const IntakeExtractionResponseSchema = z.object({
  lines: z.array(ExtractedWorkloadLineSchema).min(1).max(10),
});

export type IntakeExtractionResponse = z.infer<
  typeof IntakeExtractionResponseSchema
>;

/**
 * Validates and normalizes raw LLM JSON into safe WorkloadLine objects.
 * Unknown modelIds are mapped to the provider's flagship or mid-tier model
 * and marked in `inferredFields`.
 */
export function validateAndNormalizeIntake(
  raw: unknown
): { ok: true; lines: WorkloadLine[] } | { ok: false; error: string } {
  const parsed = IntakeExtractionResponseSchema.safeParse(raw);
  if (!parsed.success) {
    return {
      ok: false,
      error: parsed.error.issues.map((i) => i.message).join("; "),
    };
  }

  const normalized: WorkloadLine[] = parsed.data.lines.map((item, idx) => {
    const inferred = new Set(item.inferredFields);
    let model = getModelById(item.modelId);
    let provider: ProviderId = item.provider;

    if (!model) {
      const providerModels = MODELS.filter((m) => m.provider === provider);
      model = providerModels[0] ?? MODELS[0];
      inferred.add("modelId");
    } else {
      provider = model.provider;
    }

    return {
      id: `intake-${Date.now()}-${idx}`,
      label: item.label.trim(),
      provider,
      modelId: model.id,
      requestsPerMonth: item.requestsPerMonth,
      avgInputTokens: item.avgInputTokens,
      avgOutputTokens: item.avgOutputTokens,
      taskType: item.taskType as TaskType,
      qualityRequirement: item.qualityRequirement as QualityRequirement,
      repeatedPrefixPct: Math.round(item.repeatedPrefixPct),
      batchablePct: Math.round(item.batchablePct),
      inferredFields: Array.from(inferred),
    };
  });

  return { ok: true, lines: normalized };
}
