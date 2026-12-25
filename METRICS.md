# Product Metrics — TokenLens by Meterline

## North Star Metric
**Qualified High-Savings Reports Saved (`>$1,000/month` savings with email captured)**

Daily Active Users (DAU) is the wrong metric for a cost-audit calculator—engineers audit their LLM bill a few times a year, not every morning. TokenLens succeeds for Meterline only when teams with meaningful API spend trust the math enough to save/share their report and enter the sales pipeline.

## 3 Input Metrics That Drive It
1. **Calculator Completion Rate:** `% of landing-page visitors who run "Calculate Savings"` (measures intake friction—whether plain-English parsing + manual form feels fast and trustworthy).
2. **Report Save & Share Rate:** `% of completed calculations that generate a /r/[id] URL` (measures perceived accuracy and internal team virality).
3. **High-Savings Qualification Rate:** `% of saved reports showing >$1,000/mo in savings` (measures whether our GTM channels are reaching real production AI teams rather than $5/mo hobbyists).

## What We'd Instrument First
1. **Funnel events** (PostHog or Vercel Analytics, zero PII): `intake_parsed`, `intake_fallback`, `calculation_completed` (with `totalMonthlySavings` bucket), `report_saved`, and `public_report_viewed`.
2. **Referral attribution** on `/r/[id]` visits (`utm_source`, `ref=share`) to measure how many new calculators start from a shared Slack/X link.

## What Number Would Make Us Change Direction
- If **Calculator Completion Rate drops below 25%**, the intake form is too tedious—we would simplify to a 3-field quick estimator or add CSV usage import from OpenAI/Anthropic consoles.
- If **Report Save Rate is below 10%** even when savings exceed $1,000/mo, users don't trust the model-tier recommendations—we would prioritize the live side-by-side prompt spot-check feature so engineers can verify quality before switching.
