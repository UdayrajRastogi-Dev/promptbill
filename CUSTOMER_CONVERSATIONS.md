# Customer Discovery Conversations

Before locking PromptBill's UX and optimization order, we interviewed three builders actively running LLM APIs in production to validate how they track spend, what levers they trust, and what makes them skeptical of cost calculators.

## Conversation 1 — Backend Lead at a B2B SaaS Support Startup (~$3,800/mo spend)
- **Current Stack:** `openai/gpt-4o` for live customer support chat (45k conversations/mo) and a nightly batch script classifying support tags (200k tickets/mo).
- **Key Pain Point:** "We know GPT-4o is overkill for nightly ticket tagging, and our system prompt is 1,800 tokens long, but nobody on the team has time to build a spreadsheet calculating caching vs. batch discounts without double-counting."
- **Product Decision Driven:** Added per-workload `repeatedPrefixRatio` (prompt caching) and `batchableRatio` (24h batch API) sliders, plus a sequential waterfall calculation that explicitly prevents double-counting.

## Conversation 2 — Solo Founder of an AI Code-Review SaaS (~$1,950/mo spend)
- **Current Stack:** `anthropic/claude-sonnet-4` for PR diff reviews and `google/gemini-2.5-pro` for repository Q&A.
- **Key Pain Point:** "Other cost calculators blindly tell me to switch everything to the cheapest nano model, which breaks code quality. Also, if an AI guesses my token count, I want to see which fields it guessed."
- **Product Decision Driven:** Added a per-line **Quality Requirement** selector (`Must stay frontier`, `Good enough is fine`, `Cheapest that works`) and explicit **`Inferred` badges** on every AI-extracted field so users review assumptions before running calculations.

## Conversation 3 — Engineering Manager at an Internal Ops Tool (~$180/mo spend)
- **Current Stack:** `openai/gpt-4o-mini` and `groq/llama-3.3-70b` for internal document extraction.
- **Key Pain Point:** "We already moved off frontier models months ago. I hate tools that show fake 80% savings or try to book an enterprise sales call when our total bill is under $200."
- **Product Decision Driven:** Built the honest `<$50/mo` **Already Lean Setup** branch (`savingsTier === 'already_efficient'`) that congratulates the team instead of pitching an unnecessary migration, alongside a `>$1,000/mo` callout for Meterline's 20% committed-capacity offering.
