# Published Provider Pricing Sources

All token rates in `src/lib/pricing.ts` are hardcoded from published provider API pricing pages (USD per 1,000,000 tokens) and updated manually—no LLM is ever used to guess or look up prices at runtime.

## 1. Per-Million Token Rates (`src/lib/pricing.ts`)
| Provider | Model ID | Input ($/1M) | Output ($/1M) | Cache Read Discount | Batch Discount | Quality Tier |
| :--- | :--- | :---: | :---: | :---: | :---: | :---: |
| **OpenAI** | `openai/gpt-4o` | $2.50 | $10.00 | 50% off | 50% off | Frontier (3) |
| **OpenAI** | `openai/gpt-4o-mini` | $0.15 | $0.60 | 50% off | 50% off | Good Enough (2) |
| **OpenAI** | `openai/o3-mini` | $1.10 | $4.40 | 50% off | 50% off | Frontier (3) |
| **Anthropic** | `anthropic/claude-opus-4` | $15.00 | $75.00 | 90% off | 50% off | Frontier (3) |
| **Anthropic** | `anthropic/claude-sonnet-4` | $3.00 | $15.00 | 90% off | 50% off | Frontier (3) |
| **Anthropic** | `anthropic/claude-haiku-3.5` | $0.80 | $4.00 | 90% off | 50% off | Good Enough (2) |
| **Google** | `google/gemini-2.5-pro` | $1.25 | $10.00 | 75% off | 50% off | Frontier (3) |
| **Google** | `google/gemini-2.5-flash` | $0.15 | $0.60 | 75% off | 50% off | Good Enough (2) |
| **Google** | `google/gemini-2.0-flash-lite` | $0.075 | $0.30 | 75% off | 50% off | Basic (1) |
| **Mistral** | `mistral/mistral-large` | $2.00 | $6.00 | 0% | 50% off | Frontier (3) |
| **Mistral** | `mistral/mistral-small` | $0.10 | $0.30 | 0% | 50% off | Good Enough (2) |
| **Mistral** | `mistral/ministral-8b` | $0.10 | $0.10 | 0% | 50% off | Basic (1) |
| **DeepSeek** | `deepseek/deepseek-r1` | $0.55 | $2.19 | 75% off | 0% | Frontier (3) |
| **DeepSeek** | `deepseek/deepseek-chat` | $0.27 | $1.10 | 75% off | 0% | Good Enough (2) |
| **Groq** | `groq/llama-3.3-70b` | $0.59 | $0.79 | 0% | 0% | Good Enough (2) |
| **Groq** | `groq/llama-3.1-8b` | $0.05 | $0.08 | 0% | 0% | Basic (1) |

## 2. Official Reference URLs
- **OpenAI API Pricing:** [https://openai.com/api/pricing/](https://openai.com/api/pricing/)
- **Anthropic Claude Pricing:** [https://www.anthropic.com/pricing](https://www.anthropic.com/pricing)
- **Google Gemini Developer API Pricing:** [https://ai.google.dev/gemini-api/docs/pricing](https://ai.google.dev/gemini-api/docs/pricing)
- **Mistral AI Pricing:** [https://mistral.ai/products/la-plateforme#pricing](https://mistral.ai/products/la-plateforme#pricing)
- **DeepSeek API Pricing:** [https://api-docs.deepseek.com/quick_start/pricing](https://api-docs.deepseek.com/quick_start/pricing)
- **Groq On-Demand Pricing:** [https://groq.com/pricing/](https://groq.com/pricing/)
