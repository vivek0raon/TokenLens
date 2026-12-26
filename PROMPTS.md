# LLM Prompts & Schema

TokenLens uses an LLM in **exactly one place**: `POST /api/intake` (`src/app/api/intake/route.ts`), which converts plain-English workload descriptions into structured `WorkloadLine[]` objects for user review before deterministic calculation.

## Model & Parameters

- **Provider / Model:** Groq `openai/gpt-oss-120b` (with automatic 404 fallback to `openai/gpt-oss-20b` and `qwen/qwen3.6-27b` after `llama-3.3-70b-versatile` deprecation)
- **Temperature:** `0.1`
- **Max Tokens:** `900`
- **Response Format:** `json_object`
- **Timeout:** `8000ms` (`AbortController`)

## System Prompt (`src/lib/intake-prompt.ts`)

```text
You are a structured workload extraction assistant for TokenLens (by Meterline).
Your ONLY job is to convert a user's plain-English description of their LLM API usage into valid JSON matching the schema below.
Do NOT calculate costs or recommend models. Only extract what the user currently runs.

Available provider and modelId values:
<18 model catalog entries: provider="...", modelId="..." (Name, Class)>

Allowed taskType values:
- "chat"
- "classification_extraction"
- "summarisation"
- "code_generation"
- "rag_qa"
- "agentic_multistep"

Allowed qualityRequirement values:
- "must_stay_frontier" (user insists on top quality / frontier)
- "good_enough" (default when quality preference is unstated)
- "cheapest_that_works" (user wants lowest cost / simple tagging / batch jobs)

Rules:
1. Return ONLY a JSON object with a single top-level key "lines" (array of 1 to 10 objects).
2. Each object must have:
   - "label": short descriptive name (string)
   - "provider": one of the 6 provider IDs
   - "modelId": exact modelId from the catalog above
   - "requestsPerMonth": integer >= 1
   - "avgInputTokens": integer >= 1 (if unstated, infer a realistic default: e.g. 1500 for chat/RAG with system prompt, 500 for classification, 2500 for summarisation/code)
   - "avgOutputTokens": integer >= 1 (if unstated, infer a realistic default: e.g. 300 for chat, 50 for classification, 400 for summarisation/code)
   - "taskType": one of the 6 allowed task types
   - "qualityRequirement": one of the 3 allowed values
   - "repeatedPrefixPct": integer 0-100 (if "long system prompt" or "shared context" is mentioned, infer 60-80; otherwise 0-20)
   - "batchablePct": integer 0-100 (if "nightly", "async", "offline", or "batch" is mentioned, infer 100; otherwise 0)
   - "inferredFields": array of field names you had to estimate because the user did not state them explicitly (e.g. ["avgInputTokens", "avgOutputTokens", "repeatedPrefixPct"]).
3. If the user mentions "GPT-4" or "GPT-4-class" without specifying, map to provider "openai", modelId "gpt-4o" and include "modelId" in inferredFields.
4. Return strictly valid JSON with no markdown fences or extra commentary.
```

## Output Validation Schema (`src/lib/intake-schema.ts`)

Validated at runtime with Zod (`IntakeExtractionResponseSchema`):
- `lines`: array (1–10 items) of:
  - `label`: string (1–120 chars)
  - `provider`: enum `["openai", "anthropic", "google", "mistral", "deepseek", "groq"]`
  - `modelId`: string (verified against `MODELS`; unknown IDs fall back to the provider's flagship and are marked in `inferredFields`)
  - `requestsPerMonth`: int `1..1,000,000,000`
  - `avgInputTokens`: int `1..2,000,000`
  - `avgOutputTokens`: int `1..500,000`
  - `taskType`: enum of the 6 task types
  - `qualityRequirement`: enum of the 3 quality requirements
  - `repeatedPrefixPct`: number `0..100`
  - `batchablePct`: number `0..100`
  - `inferredFields`: `string[]`

## Why We Wrote It This Way & What Didn't Work

- **What didn't work initially:** An earlier prompt without explicit token defaults caused the LLM to return `0` or `null` for `avgInputTokens` when users omitted token counts (e.g. *"40k chats a month, long system prompt"*), which failed Zod `min(1)` validation.
- **Fix:** Added task-specific realistic defaults directly in Rule 2 *and* required the model to list those guessed keys in `inferredFields` so the UI highlights them with an `AI inferred` badge for user verification.
- **Explicit negative constraint:** Telling the model *"Do NOT calculate costs or recommend models"* stopped it from substituting cheaper models in the extracted current workload.
