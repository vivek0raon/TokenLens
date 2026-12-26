# TokenLens by Meterline — LLM Cost Optimizer

TokenLens is a free, zero-login web app that helps engineering leads and founders at AI-enabled startups audit their LLM API spend across 18 models and 6 providers in 30 seconds. Describe your workload in plain English or enter your volumes manually to see exact, deterministic savings from model downgrades, prompt caching, batch pricing, complexity routing, and Meterline's 20% committed capacity discount.

- **Live Deployed URL:** https://tokenlens-gray.vercel.app
- **Demo Video:** [TokenLens Demo Video](https://www.youtube.com/watch?v=rSEUy0QNmqs)

[![Watch the TokenLens Demo](https://img.youtube.com/vi/rSEUy0QNmqs/maxresdefault.jpg)](https://www.youtube.com/watch?v=rSEUy0QNmqs)

## Screenshots

### 1. Plain-English AI Intake & Workload Editor
![Workload Intake and Editor](docs/screenshots/intake.png)

### 2. Results Dashboard, Segmented Lever Meters & Top-3 Alternatives
![Results and Lever Breakdown](docs/screenshots/results.png)

### 3. Public Shareable Report (`/r/[id]`, PII-Stripped)
![Public Shareable Report](docs/screenshots/share.png)

## Quick Start

### 1. Install & Run Locally

```bash
npm install
cp .env.example .env.local
npm run dev
```

Open `http://localhost:3000`. Note: The calculator, deterministic cost engine, and local report sharing work immediately without API keys (using an in-memory fallback for reports and manual form entry if `GROQ_API_KEY` is unset).

### 2. Run Tests & Checks

```bash
npm run lint
npm run typecheck
npm test
npm run build
```

### 3. Deploy to Vercel + Supabase

1. Run `supabase/schema.sql` in your Supabase SQL Editor to create `public.tokenlens_reports`.
2. Push this repository to GitHub and import it in Vercel.
3. Configure the following Environment Variables in Vercel:
   - `GROQ_API_KEY` (server-side only, for Plain-English Intake)
   - `NEXT_PUBLIC_SUPABASE_URL`
   - `SUPABASE_SERVICE_ROLE_KEY` (server-side only)
   - `RESEND_API_KEY` (server-side only, for transactional report emails)
   - `RESEND_FROM_EMAIL` (e.g., `TokenLens <reports@yourdomain.com>`)
   - `NEXT_PUBLIC_APP_URL` (your production `https://...vercel.app` URL)
   - `DAILY_LLM_SPEND_CAP_USD=4.50` (hard-capped under $5/day)

## Decisions (5 Key Trade-Offs)

1. **Next.js App Router + TypeScript over a separate SPA + Express backend:** Kept frontend, API routes (`/api/intake`, `/api/leads`), and dynamic OG image generation (`next/og`) in one deployable unit. Trade-off: couples server runtime to Vercel/Node, which is ideal for a 6-day MVP and easy to split later.
2. **Groq (`llama-3.3-70b-versatile`) exclusively for Plain-English Intake, zero LLM in cost math:** Using an LLM only for unstructured-to-JSON extraction keeps latency under ~1s and cost under $0.001/request, while keeping every dollar figure 100% deterministic and auditable. Trade-off: requires maintaining a strict Zod schema and fallback UX.
3. **Sequential non-overlapping lever order (`downgrade → caching → batch → routing → committed`):** Applying caching and batching on the *recommended* model rather than the *current* model prevents inflated "fake" savings. Trade-off: shows smaller caching numbers when a user downgrades from Claude Opus to Gemini Flash-Lite, which is more honest.
4. **In-memory IP rate limiter + daily spend cap for MVP:** Avoided adding a Redis dependency for Day 1–5 so deployment only needs Supabase + Resend. Trade-off: rate limits reset on serverless cold starts; `ARCHITECTURE.md` details swapping to Upstash Redis for 10k reports/day.
5. **No login gate before results:** Visitors see full savings, per-line breakdowns, and top-3 alternatives before ever being asked for an email. Email is only requested to save a permanent `/r/[id]` link or subscribe to price-drop alerts.
