# Architecture — TokenLens by Meterline

## System Diagram

```mermaid
flowchart LR
    U[Visitor Browser] -->|1. Plain-English Text| API_IN[/api/intake]
    API_IN -->|Rate Limit + <$5/day Cap| GROQ[Groq Llama 3.3 70B JSON Mode]
    GROQ -->|Zod Validation| API_IN
    API_IN -->|Structured Workload + Inferred Flags| U

    U <-->|localStorage Persist| LS[(Browser Storage)]
    U -->|2. Review & Edit -> Calculate| ENGINE[Deterministic Cost Engine src/lib/cost-engine.ts]
    ENGINE -->|Instant Results| U

    U -->|3. Save Report & Email| API_LEAD[/api/leads]
    API_LEAD -->|Re-run Engine Server-Side| ENGINE
    API_LEAD -->|Insert Report + Lead| SB[(Supabase Postgres)]
    API_LEAD -->|Send Report Link| RESEND[Resend Email API]

    V[Shared Link Visitor] -->|/r/id| PUB[Public Report Page PII-Stripped]
    PUB --> SB
    PUB -->|next/og PNG| OG[/r/id/opengraph-image]
```

## Data Flow: Plain-English Input to Final Report

1. **Intake (Optional AI):** The user types a workload description (max 1,500 chars) and clicks **Parse Workload**. `POST /api/intake` checks the per-IP rate limit (10 req/min) and the daily LLM spend cap (`<$5/day`), then calls Groq (`llama-3.3-70b-versatile`) with `response_format: { type: "json_object" }` and an 8-second `AbortController` timeout.
2. **Validation & Review:** The response is parsed and validated against `IntakeExtractionResponseSchema` (Zod). Unknown model IDs fall back to the provider's flagship and are added to `inferredFields`. The UI renders the extracted lines with `AI inferred` badges so the user reviews and edits before calculating. If Groq fails, times out, or hits the budget cap, the UI displays a clear banner and falls back to the manual form.
3. **Deterministic Calculation:** Clicking **Calculate Savings** runs `optimizeWorkload(lines)` locally in `src/lib/cost-engine.ts`. No LLM is involved. Levers run sequentially (`downgrade → caching → batch → routing → committed 20%`) to guarantee zero double-counting.
4. **Lead Capture & Shareable Report:** Submitting the email form hits `POST /api/leads` (5 req/min/IP). The server **re-runs** `optimizeWorkload(lines)` so client-side tampering cannot fake savings, generates a 12-char report ID, writes to Supabase `tokenlens_reports`, and emails the `/r/[id]` link via Resend.
5. **Public View & OG Card:** `/r/[id]` queries only `(id, created_at, workload_lines, optimization_summary)`—never `email` or `company_name`—and renders a dynamic 1200×630 PNG Open Graph image at `/r/[id]/opengraph-image`.

## Why We Chose This Stack

- **Next.js 15 (App Router) + TypeScript:** Gives us server-side API routes (keeping `GROQ_API_KEY`, `SUPABASE_SERVICE_ROLE_KEY`, and `RESEND_API_KEY` completely out of the client bundle), SSR for `/r/[id]` SEO/social cards, and built-in `next/og` image generation without managing a separate backend.
- **Tailwind CSS:** Zero-runtime-CSS overhead, keeping mobile Lighthouse Performance ≥ 85 and Accessibility ≥ 90.
- **Zod:** Runtime schema validation for untrusted LLM JSON outputs and lead payloads, sharing types with TypeScript.
- **Groq:** Sub-second inference for `llama-3.3-70b-versatile` at $0.59/$0.79 per 1M tokens (~$0.0007 per intake request).

## Keeping LLM Cost and Latency Bounded

- **Hard Daily Spend Cap (<$5/day):** `src/lib/rate-limit.ts` tracks cumulative token spend per UTC day and blocks `/api/intake` at `$4.50/day` (`DAILY_LLM_SPEND_CAP_USD`), returning HTTP 503 with `{ fallback: true }`.
- **Input & Output Bounds:** Intake text is capped at 1,500 characters; Groq `max_tokens` is capped at 900.
- **Timeout & Rate Limit:** 8-second `AbortController` timeout + 10 requests/minute per IP on `/api/intake` and 5 requests/minute per IP on `/api/leads`.

## Scaling to 10,000 Reports a Day

1. **Distributed Rate Limiting & Budget Store:** Replace the in-memory `Map` in `src/lib/rate-limit.ts` with Upstash Redis (`@upstash/ratelimit`) so IP limits and the daily LLM spend counter are shared across all Vercel serverless instances.
2. **Intake Caching:** Hash normalized plain-English prompts (SHA-256) and cache parsed JSON in Redis for 24 hours so repeated example clicks or similar descriptions cost $0.
3. **Async Email Queue:** Move Resend API calls to a background queue (e.g., Inngest or Vercel Queues) so `POST /api/leads` responds in <100ms.
4. **CDN Caching on `/r/[id]`:** Reports are immutable once created, so `/r/[id]` and `/r/[id]/opengraph-image` can set `Cache-Control: public, s-maxage=86400, immutable` to offload Supabase reads.
