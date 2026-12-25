# Unit Economics — TokenLens by Meterline

## Value of a Converted Customer
Meterline sells **committed-use LLM API capacity at a flat 20% discount** off list prices and runs a **routing gateway** that offloads easy requests to smaller models.
- **Target Customer Baseline Spend:** $10,000/month ($120,000/year) gross API spend before optimization.
- **Post-Optimization Spend Through Meterline:** After 50% workload optimization, the customer routes **$5,000/month ($60,000/year)** through Meterline.
- **Gross Margin Assumption:** Meterline buys wholesale committed capacity from providers (30–35% volume discount) and resells at 20% off list, yielding an estimated **15% net gross margin** on routed spend, plus a **$299/month platform/routing fee** for enterprise SLA & analytics.
- **Annual Gross Profit per Customer:** `($60,000 × 15%) + ($299 × 12) = $9,000 + $3,588 = $12,588/year` (~$1,049/month gross profit).
- **LTV (24-month average retention, conservative for infra):** **$25,176** gross profit per customer.

## Customer Acquisition Cost (CAC) by Organic Channel
With $0 paid ad spend, CAC is driven by founder/engineering time + minimal infra:
- **LLM Intake Infra Cost:** Groq `llama-3.3-70b-versatile` costs ~$0.0007 per intake parse (hard-capped at <$5/day). Even at 5,000 parses/month, infra is **<$4/month**.
- **Show HN / Product Hunt / X Threads:** ~15 hours of founder time (~$1,500 opportunity cost) yielding ~5 converted customers = **~$300 blended CAC**.
- **Direct Community Audits (MLOps / Discord):** ~10 hours/month yielding ~2 customers = **~$500 CAC**.
- **Referral / `/r/[id]` Share Loop:** Near-$0 marginal cost; lowers blended CAC below **$250** as sharing compounds.
- **LTV : CAC Ratio:** `$25,176 / $300 ≈ 84:1` (payback period < 1 month).

## Required Conversion Funnel (Report → Call → Customer)
Assume 1,000 completed TokenLens reports per month:
- **Report → Lead Email Saved (`/r/[id]`):** **20%** → 200 leads/month.
- **Lead → High-Savings Qualified (`>$1k/mo` savings) & Call Booked:** **15%** of leads → 30 calls booked/month.
- **Call Booked → Paying Meterline Customer:** **25%** close rate → **7.5 new customers/month**.
- **Overall Report → Customer Conversion:** **0.75%** (1 paying customer per ~133 reports).
- At 7.5 customers/month × $12,588/yr gross profit, each month of funnel adds **$94,410/yr** in gross profit against ~$2,250 in acquisition/sales effort.

## Path to $1M ARR in 18 Months
If Meterline counts **net platform + margin ARR** (~$12,588/customer/year), **$1M ARR requires ~80 active paying customers** (or ~4.5 net-new customers/month over 18 months). For that to hold:
1. TokenLens must sustain **~600–800 completed reports/month** via SEO (`"LLM cost calculator"`), `/r/[id]` Slack/X sharing, and Product Hunt/HN spikes.
2. At least **30%** of reports must show `>$1,000/mo` in savings (meaning we must attract mid-market/Series A+ teams, not just hobbyists).
3. Meterline's routing gateway must deliver **drop-in OpenAI SDK compatibility** (`baseURL` swap in 5 minutes) so 25% of booked calls convert without a 3-month procurement cycle.
