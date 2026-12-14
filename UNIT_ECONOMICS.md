# Unit Economics — PromptBill by Meterline

PromptBill acts as a self-serve acquisition funnel for **Meterline's committed-capacity LLM discount offering** (20% flat savings across major LLM providers without single-model lock-in).

## 1. Cost to Serve a Free User (COGS per Audit)
- **Hosting & Edge Compute (Vercel Hobby/Pro):** ~$0.0002 per page load + OG image generation.
- **Plain-English AI Intake (`POST /api/intake`):**
  - Uses `gpt-4o-mini` / `gemini-2.0-flash` (~700 input tokens + ~450 output tokens) = **~$0.0004 per AI parse**.
  - **Hard Safety Ceiling:** Server-side rate limiting (10 req/hr per IP) + daily spend tracker capped at **$4.50/day** (strictly below the $5/day limit), falling back automatically to the zero-cost manual form.
- **Deterministic Cost Engine & Shareable Links:** **$0.00** (pure TypeScript math + URL-encoded state, zero database read/write cost per view).
- **Total Marginal Cost per Visitor Audit:** **<$0.001** (less than one-tenth of a cent).

## 2. Revenue & Conversion Funnel (Meterline Committed Capacity)
- **Target ICP:** Engineering leads / CTOs spending **$2,000 – $50,000+/month** on OpenAI, Anthropic, or Google APIs who want committed-use discounts without committing to a single provider.
- **Illustrative Funnel Assumptions (per 1,000 monthly tool visitors):**
  - **1,000** visitors run an audit (organic search, shared `/report/[id]` links with OG cards, dev communities).
  - **12% (120 users)** submit their email for the full migration report / price-drop alerts.
  - **25% of leads (30 teams)** qualify in the `>$1,000/mo` high-savings tier (`savingsTier === 'high_savings'`).
  - **15% close rate (4.5 customers/mo)** sign a Meterline committed-capacity agreement at an average **$5,000/mo** managed LLM spend.
- **Meterline Gross Margin:** ~**8%–12% net spread** on committed capacity volume = **$400 – $600/mo gross profit per customer** (**$4,800 – $7,200/yr LTV** assuming 12-month retention).

## 3. CAC & Payback Period
- **Organic / Viral Loop CAC:** Shared `/report/[id]` links carry dynamic `/api/og` cards showing exact annual savings (`$X/yr`), driving referral traffic at near-zero marginal CAC (<$50/customer blended infra + content cost).
- **Payback Period:** **< 1 month** on first monthly billing cycle.