# Model Quality Tiers

Each model in `src/lib/pricing.ts` is assigned a task-specific quality score (`3` = Frontier, `2` = Good Enough / Mid-tier, `1` = Cheapest That Works / Basic) based on public leaderboards and provider documentation.

## Sources & Benchmarks
- **Chatbot Arena (LMSYS):** https://lmarena.ai/ (general chat, instruction following)
- **Artificial Analysis Intelligence Index:** https://artificialanalysis.ai/ (quality vs. price & throughput across providers)
- **SWE-bench Verified:** https://www.swebench.com/ (code generation & agentic multi-step)
- **Provider Documentation:** Official model cards from OpenAI, Anthropic, Google, Mistral, DeepSeek, and Groq.

## Tier Breakdown by Task Type
- **Chat & RAG/Q&A:** Tier 3 includes GPT-4o, Claude Sonnet 4, Claude 3.5 Sonnet, Gemini 2.5 Pro, Mistral Large, and DeepSeek R1/V3. Tier 2 covers GPT-4.1 Mini, GPT-4o Mini, Claude 3.5 Haiku, Gemini 2.5 Flash, Mistral Small, and Llama 3.3 70B.
- **Classification / Extraction & Summarisation:** Mid-tier models like Gemini 2.5 Flash, GPT-4.1 Mini, and Llama 3.3 70B perform at Tier 3 parity on structured extraction and summarisation, enabling safe downgrades from flagship models.
- **Code Generation & Agentic Multi-Step:** Kept strict—only flagship reasoning/coding leaders (Claude Sonnet 4, GPT-4o, Gemini 2.5 Pro, DeepSeek R1) receive Tier 3. Smallest 8B/Lite models are capped at Tier 1 to avoid recommending unreliable downgrades for complex agent loops.

## Where Judgment Was Used
- **DeepSeek V3 (Off-Peak / Lite):** Priced using DeepSeek's off-peak discount tier; rated Tier 2 for general tasks and Tier 1 for agentic workflows due to latency variance.
- **Groq Llama 4 Scout 17B & Llama 3.1 8B:** Rated Tier 2 on classification/extraction due to strong structured JSON adherence at ultra-low cost, while kept at Tier 1 for code generation and agentic tasks.