# Go-To-Market Plan — TokenLens by Meterline

## Exact Target User
**VP of Engineering, Head of AI, or Founding Engineer at a Seed to Series B B2B SaaS company (10–80 employees)** spending **$2,000–$30,000/month** on OpenAI or Anthropic APIs. They launched AI features 6–18 months ago on a frontier model (`gpt-4o` or `claude-opus`/`sonnet`) to ship fast, and haven't re-architected their model mix since.

## The Moment They Need TokenLens
They just opened their monthly OpenAI/Anthropic invoice—or their CFO/finance lead pinged them in Slack asking *"Why did our AI COGS jump 40% this month?"* They search Google for `"OpenAI vs Gemini Flash pricing calculator"`, `"reduce LLM API costs"`, or `"prompt caching savings calculator"`.

## Where They Spend Time Online
- **Newsletters & Aggregators:** Hacker News (`Show HN`), Latent Space, TLDR AI, Ben's Bites.
- **Communities & Discords:** MLOps Community Slack, Latent Space Discord, LangChain/LlamaIndex Discords, r/LocalLLaMA & r/SaaS.
- **X (Twitter) Lists:** AI engineering practitioners (e.g., Simon Willison, Swyx, Hamel Husain, Applied AI founders).

## First 100 Users in 30 Days ($0 Paid Budget)
1. **Days 1–7 — "Show HN" + Interactive Tear-Downs (Target: 40 users):** Publish a `Show HN: TokenLens – Deterministic LLM cost optimizer (no login, open pricing math)` post alongside a short X thread tearing down 3 real-world workload archetypes (e.g., *"How a 40k-chat support bot + 200k-ticket tagger wastes $3,800/mo"*).
2. **Days 8–18 — Community Office Hours & Open-Source Pricing Repo (Target: 35 users):** Open-source the `PRICING_SOURCES.md` + `cost-engine.ts` package as a standalone reference, and post in MLOps Community and Latent Space Discord `#cost-optimization` channels offering free 5-minute stack audits.
3. **Days 19–30 — Product Hunt Launch + Slack Share Loop (Target: 25+ users):** Launch on Product Hunt on a Tuesday morning, leaning on the `/r/[id]` OG card so every engineer who runs their numbers shares their savings card in internal engineering Slacks and on X.

## One Distribution Channel Only Meterline Could Use
**Meterline's "Shadow Savings" Gateway Trial:** Anyone who signs up for Meterline's free routing proxy or uploads 24 hours of anonymized API logs gets an automated weekly TokenLens diff email (*"Last week you spent $1,420 on GPT-4o; Meterline's router would have delivered the same eval score for $310"*). Competitors without a live routing gateway cannot prove savings against a team's actual production traffic distribution.

## What Good Week-1 Numbers Look Like
- **300+** unique visitors
- **120+** completed workload calculations (≥40% activation)
- **25+** saved/shared `/r/[id]` reports (≥20% report save rate)
- **5+** qualified `>$1,000/mo savings` leads booking a Meterline capacity review
