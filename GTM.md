# Go-To-Market (GTM) Playbook — PromptBill by Meterline

## 1. Ideal Customer Profile (ICP)
- **Primary Buyer:** CTOs, VP Engineering, and Staff AI Engineers at Seed–Series B startups spending **$2,000 – $50,000/month** across OpenAI, Anthropic, or Google Gemini.
- **Trigger Event:** Monthly LLM invoice spikes after shipping a new chat, RAG, or background agent workflow—or finance asks engineering to cut inference margins before a fundraise/board review.

## 2. Product-Led Acquisition Loop (Shareable Audits + Dynamic OG Cards)
1. **30-Second Plain-English Audit:** Engineers paste a 2-sentence description of their stack (`POST /api/intake`), review `Inferred` token fields, and generate a deterministic waterfall breakdown.
2. **Slack / Boardroom Viral Sharing:** Every report encodes its parameters into a stateless URL (`/report/pb_...`) paired with a dynamic 1200×630 OpenGraph preview card (`/api/og?id=...`) displaying `$X/yr` annual savings. When an engineer pastes the link into `#eng-infra` or `#finance`, teammates click through and audit their own services.

## 3. Distribution Channels (First 90 Days)
- **Developer Communities & Launch Posts:** Show HN, r/LocalLLaMA, r/MachineLearning, and X/LinkedIn tear-downs auditing real-world architectures (e.g., *"How a 40k/mo support bot + 200k ticket tagger cuts spend by 64% without losing frontier quality"*).
- **Programmatic SEO Comparison Pages:** Leverage `src/lib/pricing.ts` (18 models across 6 providers) to publish high-intent pages (`"GPT-4o vs Claude Sonnet 4 vs Gemini 2.5 Pro API Cost Calculator"`).
- **Direct Outbound with Pre-Built Demo Audits:** Send personalized `/report/pb_...` links modeled on a prospect's public job postings or tech stack.

## 4. Conversion to Meterline Committed Capacity
- Users whose savings exceed **$1,000/month** see the high-impact Meterline Committed Capacity CTA (unlocking an additional **20% flat discount** across providers without single-vendor lock-in).
- Capturing their work email via `/api/leads` delivers a tailored migration checklist and routes qualified high-spend leads to Meterline onboarding.
