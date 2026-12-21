# Build Log — TokenLens by Meterline

## Day 1 — 2026-12-21
**Hours worked:** 3.5
**Shipped today:** Initialized Next.js 15 + TypeScript + Tailwind CSS project (`meterline-tokenlens`), defined core domain types in `src/lib/types.ts`, and compiled the 18-model pricing catalog across OpenAI, Anthropic, Google Gemini, Mistral, DeepSeek, and Llama on Groq (`src/lib/models.ts`).
**Learned:** Provider caching and batch rules vary wildly—Anthropic charges a 1.25× write surcharge on 5-minute TTL caches and stacks 50% batch on top, whereas Groq on-demand endpoints have neither caching nor 24h batch modeled.
**Stuck on:** DeepSeek retired `deepseek-chat` and `deepseek-reasoner` in favor of `deepseek-v4-pro` and `deepseek-flash` with peak/off-peak windows; decided to model both peak and off-peak Flash variants explicitly so nightly batch-like jobs show real off-peak savings.
**Tomorrow:** Build the deterministic cost engine (`src/lib/cost-engine.ts`) with strict sequential lever ordering and write unit tests proving zero double-counting.
