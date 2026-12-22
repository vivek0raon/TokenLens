# Pricing Sources

All prices in USD per 1 million tokens, verified against official provider documentation on **2026-12-25**.

## OpenAI
- `gpt-4o`: input $2.50 / output $10.00 per 1M tokens — https://openai.com/api/pricing/ — checked 2026-12-25
- `gpt-4.1-mini`: input $0.40 / output $1.60 per 1M tokens — https://openai.com/api/pricing/ — checked 2026-12-25
- `gpt-4.1-nano`: input $0.10 / output $0.40 per 1M tokens — https://openai.com/api/pricing/ — checked 2026-12-25
- Prompt caching: `gpt-4o` cached input $1.25 (50% off); `gpt-4.1-mini` $0.10 (75% off); `gpt-4.1-nano` $0.025 (75% off) per 1M tokens — https://openai.com/api/pricing/ — checked 2026-12-25
- Batch API: 50% discount on input and output tokens (24h turnaround) — https://openai.com/api/pricing/ — checked 2026-12-25

## Anthropic
- `claude-opus-5.5`: input $4.00 / output $20.00 per 1M tokens — https://www.anthropic.com/pricing#api — checked 2026-12-25
- `claude-sonnet-5.5`: input $2.00 / output $10.00 per 1M tokens — https://www.anthropic.com/pricing#api — checked 2026-12-25
- `claude-haiku-5.5`: input $0.10 / output $0.50 per 1M tokens (≤100k context) — https://www.anthropic.com/pricing#api — checked 2026-12-25
- Prompt caching: write 1.25× base input (5-min TTL); read $0.20 (Opus), $0.10 (Sonnet), $0.01 (Haiku) per 1M tokens — https://www.anthropic.com/pricing#api — checked 2026-12-25
- Batch API: 50% discount on input, output, and caching rates (24h turnaround) — https://www.anthropic.com/pricing#api — checked 2026-12-25

## Google (Gemini)
- `gemini-2.5-pro`: input $1.25 / output $10.00 per 1M tokens (≤200k prompts) — https://ai.google.dev/gemini-api/docs/pricing — checked 2026-12-25
- `gemini-2.5-flash`: input $0.30 / output $2.50 per 1M tokens — https://ai.google.dev/gemini-api/docs/pricing — checked 2026-12-25
- `gemini-2.5-flash-lite`: input $0.10 / output $0.40 per 1M tokens — https://ai.google.dev/gemini-api/docs/pricing — checked 2026-12-25
- Context caching: 90% discount on cached input reads ($0.125 Pro, $0.03 Flash, $0.01 Flash-Lite per 1M tokens) — https://ai.google.dev/gemini-api/docs/pricing — checked 2026-12-25
- Batch API: 50% discount on standard rates — https://ai.google.dev/gemini-api/docs/pricing — checked 2026-12-25

## Mistral AI
- `mistral-large`: input $0.70 / output $2.10 per 1M tokens — https://mistral.ai/pricing#api-pricing — checked 2026-12-25
- `mistral-small`: input $0.15 / output $0.60 per 1M tokens — https://mistral.ai/pricing#api-pricing — checked 2026-12-25
- `ministral-3b`: input $0.10 / output $0.10 per 1M tokens — https://mistral.ai/pricing#api-pricing — checked 2026-12-25
- Prompt caching: `mistral-large` cached input $0.07 per 1M tokens (90% off); Small/Ministral N/A — https://mistral.ai/pricing#api-pricing — checked 2026-12-25
- Batch API: 50% discount on standard rates — https://mistral.ai/pricing#api-pricing — checked 2026-12-25

## DeepSeek
- `deepseek-v4-pro` (Peak): input $1.32 / output $3.96 per 1M tokens — https://api-docs.deepseek.com/quick_start/pricing — checked 2026-12-25
- `deepseek-flash` (Peak): input $0.30 / output $1.20 per 1M tokens — https://api-docs.deepseek.com/quick_start/pricing — checked 2026-12-25
- `deepseek-flash-offpeak` (Off-Peak 50% window): input $0.15 / output $0.60 per 1M tokens — https://api-docs.deepseek.com/quick_start/pricing — checked 2026-12-25
- Prompt caching (automatic): cache hit $0.044 (`deepseek-v4-pro`), $0.006 (`deepseek-flash` peak), $0.003 (`deepseek-flash` off-peak) per 1M tokens — https://api-docs.deepseek.com/quick_start/pricing — checked 2026-12-25

## Llama on Groq
- `llama-3.3-70b-versatile`: input $0.59 / output $0.79 per 1M tokens — https://groq.com/pricing/ — checked 2026-12-25
- `llama-4-maverick`: input $0.20 / output $0.60 per 1M tokens — https://groq.com/pricing/ — checked 2026-12-25
- `llama-3.1-8b-instant`: input $0.05 / output $0.08 per 1M tokens — https://groq.com/pricing/ — checked 2026-12-25
- Prompt caching & 24h Batch: Not modeled (0% assumed) on Groq standard on-demand endpoints — https://groq.com/pricing/ — checked 2026-12-25
