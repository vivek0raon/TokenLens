# Landing Copy — TokenLens by Meterline

## Hero
- **Headline (8 words):** Stop paying frontier prices for every LLM call.
- **Subheadline (24 words):** Describe your AI workload in plain English. See exact model downgrades, prompt caching, batch, and routing savings in 30 seconds—no login required.
- **Primary CTA:** `Calculate Savings` (and `Parse Workload` for plain-English intake)

## Social Proof Block (Mocked)
> *[Mocked Testimonial — clearly labeled as mocked in the UI]*
>
> "We were sending 300k classification calls a month to GPT-4o just because we set it up at launch. TokenLens showed us $3,400/mo in immediate savings without touching our core chat quality."
> — **Engineering Lead, Series A B2B SaaS (mocked example)**

## FAQ (5 Questions)

1. **Is my data stored?**
   Your workload form stays in your browser's `localStorage`. We only store a report in Supabase if you explicitly submit your email to generate a shareable link—and public `/r/[id]` URLs strip your email and company name.

2. **How accurate is this?**
   All cost math is 100% deterministic using published per-token list prices (verified 2026-12-25), real cache-hit and batch multipliers, and sequential non-overlapping levers verified in our test suite.

3. **Where is AI used in TokenLens?**
   Only in the optional plain-English parser (Groq `llama-3.3-70b-versatile`) to turn prose into form fields. Every inferred field is marked for your review, and you can use the manual form with AI completely off.

4. **Why doesn't TokenLens stack caching savings on my old model?**
   Because caching savings on a model you just replaced aren't real savings. We apply model downgrades first, then calculate caching, batching, routing, and Meterline's 20% committed discount on the remaining spend.

5. **What if my setup is already optimized?**
   If your savings are under $50/month, TokenLens tells you honestly instead of inventing savings, and lets you opt into price-drop alerts for your current stack.
