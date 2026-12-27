# Engineering Devlog — TokenLens by Meterline

> For the day-by-day formatted log (`## Day X — YYYY-MM-DD`), see [BUILD_LOG.md](BUILD_LOG.md).

## Technical Milestones

- **2026-12-21 — Foundation & Catalog:** Scaffolded Next.js 15 + TypeScript + Tailwind CSS (`meterline-tokenlens`), defined workload/optimization domain types (`src/lib/types.ts`), and compiled the 18-model pricing catalog across OpenAI, Anthropic, Google Gemini, Mistral, DeepSeek, and Llama on Groq (`src/lib/models.ts`).
- **2026-12-22 — Deterministic Cost Engine:** Implemented sequential, non-overlapping cost optimization (`downgrade → caching → batch → routing → 20% Meterline committed`) in `src/lib/cost-engine.ts` and proved exact dollar conservation in `tests/cost-engine.test.ts`.
- **2026-12-23 — Bounded Plain-English Intake:** Built `POST /api/intake` using Groq JSON mode + Zod validation (`src/lib/intake-schema.ts`), `AI inferred` field tracking, per-IP rate limiting, 8s timeout, 1,500-char input cap, and a hard `<$5/day` spend cap (`src/lib/rate-limit.ts`).
- **2026-12-24 — Dashboard & Shareable Reports:** Built the `localStorage`-persisted multi-line workload editor (`src/components/OptimizerClient.tsx`), results dashboard (`src/components/ResultsView.tsx`), PII-stripped public `/r/[id]` page, and dynamic 1200×630 PNG Open Graph card (`src/app/r/[id]/opengraph-image.tsx`).
- **2026-12-25 — Lead Capture, CI & Docs:** Wired up Supabase (`supabase/schema.sql`) and Resend email delivery in `POST /api/leads`, added GitHub Actions CI (`.github/workflows/ci.yml`), and authored architecture, GTM, unit economics, and metrics docs.
- **2026-12-26 — Live Deployment & Runtime Fixes:** Deployed to Vercel (`https://tokenlens-gray.vercel.app`), fixed a Satori flex-child runtime error in `opengraph-image.tsx`, added `src/app/icon.tsx`, migrated Groq intake from retired `llama-3.3-70b-versatile` to `openai/gpt-oss-120b` with 404 fallback, and upgraded the dashboard UI with segmented tick-bar meters.
- **2026-12-27 — UX Polish & Lighthouse 100/96/100:** Added a deterministic plain-English report summary, dark mode (`ThemeToggle.tsx`), interactive FAQ accordion, staggered CSS animations, and a click-to-play YouTube demo facade—achieving Mobile Lighthouse **100 Performance / 96 Accessibility / 100 Best Practices / 100 SEO**.
