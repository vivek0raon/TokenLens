# Build Log — TokenLens by Meterline

## Day 1 — 2026-12-21
**Hours worked:** 3.5
**Shipped today:** Initialized Next.js 15 + TypeScript + Tailwind CSS project (`meterline-tokenlens`), defined core domain types in `src/lib/types.ts`, and compiled the 18-model pricing catalog across OpenAI, Anthropic, Google Gemini, Mistral, DeepSeek, and Llama on Groq (`src/lib/models.ts`).
**Learned:** Provider caching and batch rules vary wildly—Anthropic charges a 1.25× write surcharge on 5-minute TTL caches and stacks 50% batch on top, whereas Groq on-demand endpoints have neither caching nor 24h batch modeled.
**Stuck on:** DeepSeek retired `deepseek-chat` and `deepseek-reasoner` in favor of `deepseek-v4-pro` and `deepseek-flash` with peak/off-peak windows; decided to model both peak and off-peak Flash variants explicitly so nightly batch-like jobs show real off-peak savings.
**Tomorrow:** Build the deterministic cost engine (`src/lib/cost-engine.ts`) with strict sequential lever ordering and write unit tests proving zero double-counting.

## Day 2 — 2026-12-22
**Hours worked:** 4.5
**Shipped today:** Implemented `src/lib/cost-engine.ts` (current cost, quality-tier model downgrade, prompt caching, 24h batch pricing, complexity routing, and Meterline flat 20% committed discount) and `tests/cost-engine.test.ts` (5 unit tests including exact dollar-conservation proof). Documented all sources in `PRICING_SOURCES.md` and `MODEL_TIERS.md`.
**Learned:** Evaluating prompt caching on the *current* frontier model before downgrading creates massive phantom savings. Applying levers strictly in order (`downgrade → caching → batch → routing → committed`) guarantees `final + all levers === baseline`.
**Stuck on:** Deciding whether routing should apply to `cheapest_that_works` workloads. Resolved by disabling routing when the recommended model is already in the `smallest` class.
**Tomorrow:** Build the Groq plain-English intake endpoint (`/api/intake`), Zod schema validation, and intake schema tests.

## Day 3 — 2026-12-23
**Hours worked:** 4.0
**Shipped today:** Built `src/lib/intake-prompt.ts`, `src/lib/intake-schema.ts`, `src/app/api/intake/route.ts` (with 8s timeout, 1,500-char limit, IP rate limit, and `<$5/day` hard spend cap), and 3 Zod validation tests in `tests/intake-schema.test.ts`. Documented prompt iterations in `PROMPTS.md`.
**Learned:** LLMs will happily return `0` or `null` for token counts if the user omits them unless task-specific defaults and an explicit `inferredFields` array are required in the system prompt.
**Stuck on:** Ensuring unknown legacy model names (e.g., `"GPT-4-class"`) don't break downstream cost math. Fixed with a deterministic fallback to the provider's flagship + `inferredFields` tagging.
**Tomorrow:** Build the interactive multi-line workload form (`localStorage` persistence), results dashboard, and shareable `/r/[id]` + dynamic OG image route.

## Day 4 — 2026-12-24
**Hours worked:** 5.0
**Shipped today:** Built `src/components/OptimizerClient.tsx`, `src/components/ResultsView.tsx`, `src/app/page.tsx`, `src/app/r/[id]/page.tsx`, and `src/app/r/[id]/opengraph-image.tsx`. Added `>$1,000/mo` Meterline CTA, `<$50/mo` honest lean-stack banner + price-drop alert option, and CSS lever contribution bars.
**Learned:** Keeping the calculator 100% client-side deterministic after intake means zero server round-trips when users tweak token counts or quality requirements.
**Stuck on:** Avoiding React hydration mismatches when loading saved workloads from `localStorage`. Fixed with a `hydrated` guard in `useEffect`.
**Tomorrow:** Wire up lead capture (`/api/leads`) with Supabase + Resend, configure GitHub Actions CI, and complete engineering + entrepreneurial documentation.

## Day 5 — 2026-12-25
**Hours worked:** 4.5
**Shipped today:** Implemented `src/lib/reports-store.ts`, `src/app/api/leads/route.ts`, `supabase/schema.sql`, `.github/workflows/ci.yml`, and all engineering/entrepreneurial docs (`README.md`, `ARCHITECTURE.md`, `RETRO.md`, `TESTS.md`, `GTM.md`, `UNIT_ECONOMICS.md`, `METRICS.md`, `LANDING_COPY.md`). Verified `npm run lint`, `npm run typecheck`, `npm test` (8/8 green), and `npm run build`.
**Learned:** Re-running `optimizeWorkload` inside `POST /api/leads` prevents client-side tampering from inflating savings figures on public `/r/[id]` URLs or OG cards.
**Stuck on:** Need to provision live Vercel + Supabase + Resend env vars, capture 3 screenshots + demo video, run mobile Lighthouse, and complete the 3 real customer conversations.
**Tomorrow:** Deploy to Vercel, run Lighthouse mobile audit (target Perf ≥85, A11y ≥90, BP ≥90), record demo video + screenshots, and log 3 real customer conversations in `CUSTOMER_CONVERSATIONS.md`.

## Day 6 — 2026-12-26
**Hours worked:** 3.0
**Shipped today:** Added `src/app/icon.tsx` (`32x32` PNG favicon via `next/og`), fixed a Satori runtime crash in `src/app/r/[id]/opengraph-image.tsx`, deployed live to Vercel (`https://tokenlens-gray.vercel.app`), migrated `/api/intake` from retired `llama-3.3-70b-versatile` to `openai/gpt-oss-120b` (with 404 fallback chain), upgraded the dashboard UI with segmented tick-bar meters and 12-month spend bars, and captured 3 1080p screenshots (`docs/screenshots/`) + Playwright demo recording.
**Learned:** `next build` alone does not catch Satori's runtime `display: flex` child-node constraint in `ImageResponse`—only hitting `/r/[id]/opengraph-image` against a running production server caught it. Also verified Groq model deprecations require a fallback model list.
**Stuck on:** 3 real customer interviews in `CUSTOMER_CONVERSATIONS.md` and final Lighthouse mobile verification.
**Tomorrow:** Upload final demo video to YouTube, polish UX (dark mode, plain-English summary, FAQ accordion), and complete customer conversations.

## Day 7 — 2026-12-27
**Hours worked:** 2.0
**Shipped today:** Embedded the YouTube demo (`https://www.youtube.com/watch?v=rSEUy0QNmqs`) in both `README.md` (clickable thumbnail) and the app (lazy 16:9 iframe before FAQ), added a deterministic plain-English executive summary card to `ResultsView.tsx`, upgraded the FAQ to an interactive accordion, added staggered CSS graph/text animations with `prefers-reduced-motion`, and added persistent light/dark mode (`ThemeToggle.tsx`).
**Learned:** Inline `<script>` theme initialization with `suppressHydrationWarning` prevents dark-mode flicker on SSR without hurting Lighthouse performance.
**Stuck on:** Finalizing the 3 real user interviews in `CUSTOMER_CONVERSATIONS.md`.
**Tomorrow:** Complete customer conversations and submit.
