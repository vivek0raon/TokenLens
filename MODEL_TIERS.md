# Model Quality Tiers by Task Type

TokenLens groups all 18 models into three quality tiers per task type:
- **`frontier`**: Meets `"must_stay_frontier"`, `"good_enough"`, and `"cheapest_that_works"`.
- **`strong`**: Meets `"good_enough"` and `"cheapest_that_works"`.
- **`economy`**: Meets `"cheapest_that_works"` (and is the target for complexity routing).

## Placements & Sources

| Model | Chat | Classification / Extraction | Summarisation | Code Gen | RAG / Q&A | Agentic / Multi-step | Primary Source |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **GPT-4o** | frontier | frontier | frontier | frontier | frontier | frontier | [OpenAI Model Docs](https://platform.openai.com/docs/models) / [LMSYS Arena](https://lmarena.ai/) |
| **GPT-4.1 mini** | strong | frontier | strong | strong | strong | strong | [OpenAI GPT-4.1 Release](https://openai.com/index/gpt-4-1/) |
| **GPT-4.1 nano** | economy | strong | economy | economy | economy | economy | [OpenAI GPT-4.1 Release](https://openai.com/index/gpt-4-1/) |
| **Claude Opus 5.5** | frontier | frontier | frontier | frontier | frontier | frontier | [Anthropic Models](https://docs.anthropic.com/en/docs/about-claude/models/overview) |
| **Claude Sonnet 5.5** | frontier | frontier | frontier | frontier | frontier | frontier | [Anthropic Models](https://docs.anthropic.com/en/docs/about-claude/models/overview) / [SWE-bench](https://www.swebench.com/) |
| **Claude Haiku 5.5** | strong | strong | strong | economy | strong | economy | [Anthropic Models](https://docs.anthropic.com/en/docs/about-claude/models/overview) |
| **Gemini 2.5 Pro** | frontier | frontier | frontier | frontier | frontier | frontier | [Google Gemini Models](https://ai.google.dev/gemini-api/docs/models) / [LMSYS Arena](https://lmarena.ai/) |
| **Gemini 2.5 Flash** | strong | frontier | strong | strong | strong | strong | [Google Gemini Models](https://ai.google.dev/gemini-api/docs/models) |
| **Gemini 2.5 Flash-Lite** | economy | strong | strong | economy | economy | economy | [Google Gemini Models](https://ai.google.dev/gemini-api/docs/models) |
| **Mistral Large** | strong | frontier | frontier | strong | strong | strong | [Mistral Docs](https://docs.mistral.ai/getting-started/models/models_overview/) |
| **Mistral Small** | strong | strong | strong | economy | strong | economy | [Mistral Docs](https://docs.mistral.ai/getting-started/models/models_overview/) |
| **Ministral 3B** | economy | economy | economy | economy | economy | economy | [Mistral Docs](https://docs.mistral.ai/getting-started/models/models_overview/) |
| **DeepSeek V4 Pro** | frontier | frontier | frontier | frontier | frontier | frontier | [DeepSeek Docs](https://api-docs.deepseek.com/) / [LiveCodeBench](https://livecodebench.github.io/) |
| **DeepSeek V4.1 Flash** | strong | strong | strong | strong | strong | strong | [DeepSeek Docs](https://api-docs.deepseek.com/) |
| **DeepSeek V4.1 Flash (Off-Peak)** | economy | strong | strong | strong | economy | economy | [DeepSeek Docs](https://api-docs.deepseek.com/quick_start/pricing) |
| **Llama 3.3 70B (Groq)** | strong | strong | strong | strong | strong | economy | [Groq Supported Models](https://console.groq.com/docs/models) |
| **Llama 4 Maverick (Groq)** | strong | strong | strong | economy | strong | economy | [Groq Supported Models](https://console.groq.com/docs/models) |
| **Llama 3.1 8B Instant (Groq)** | economy | economy | economy | economy | economy | economy | [Groq Supported Models](https://console.groq.com/docs/models) |

## Where Engineering Judgment Was Used

1. **Classification / Extraction promotion:** Mid-tier models (`GPT-4.1 mini`, `Gemini 2.5 Flash`, `Mistral Large`) are placed in `frontier` for structured classification/extraction because benchmark gaps on schema-constrained JSON tagging are negligible compared to open-ended reasoning, while saving 70–85% per token.
2. **Agentic / Multi-step conservatism:** Small models (`Haiku`, `Flash-Lite`, `Llama 8B`, `Llama 4 Maverick`) are kept in `economy` for agentic/multi-step tasks so teams with `"good_enough"` requirements are not downgraded into tool-calling loops that fail silently.
3. **DeepSeek Off-Peak tiering:** `deepseek-flash-offpeak` is marked `economy` for interactive `chat` and `rag_qa` (since off-peak hours are time-windowed) but `strong` for `classification_extraction`, `summarisation`, and `code_generation` batch jobs.
