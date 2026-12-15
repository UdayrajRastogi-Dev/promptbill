# Development Log — PromptBill

**Live Production URL:** [https://promptbill-two.vercel.app](https://promptbill-two.vercel.app)  
**GitHub Repository:** [https://github.com/UdayrajRastogi-Dev/promptbill](https://github.com/UdayrajRastogi-Dev/promptbill)  
**Tech Stack:** Next.js 16 (App Router), TypeScript, Tailwind CSS, Neon Serverless Postgres, Google Gemini API, Vitest

---

## Day 1 — Problem Framing, Pricing Dataset & Deterministic Engine

### Objectives
- Define the core financial problem: engineering teams default to frontier models (GPT-4o, Claude Sonnet/Opus, Gemini Pro) across routine workloads without prompt caching or async batching.
- Establish a deterministic, unit-tested cost calculation engine in `src/lib/` completely decoupled from LLM inference.

### Engineering Work Completed
- Modeled per-million-token input, output, cached-input, and batch rates across six providers (`OpenAI`, `Anthropic`, `Google Gemini`, `Mistral`, `DeepSeek`, `Groq`).
- Built sequential, double-count-free optimization stacking so savings compound on remaining spend rather than summing standalone percentages:
  1. **Quality-Safe Model Right-Sizing** (with frontier lock guardrails for high-reasoning workloads)
  2. **Prompt Prefix Caching** (applied strictly to the cacheable prefix share)
  3. **Async Batch Processing** (50% discount applied to batch-eligible workloads)
- Added an honest low-spend branch (`<$50/mo` or already-efficient mini/flash tiers) that reports an *Already Lean* status instead of forcing artificial recommendations.
- Wrote Vitest unit tests (`npm test`) covering multi-workload aggregation, caching math, batch discounts, and frontier quality overrides.

---

## Day 2 — Plain-English AI Intake & Guardrails (`/api/intake`)

### Objectives
- Allow users to describe multi-service LLM usage in plain English without manually estimating token counts.
- Protect public serverless endpoints against abuse and runaway API bills.

### Engineering Work Completed
- Built `POST /api/intake` using structured JSON extraction validated through a strict Zod schema.
- Added explicit `inferredFields` metadata tracking so every parameter estimated by the parser (such as average token counts or cache ratios) renders with an **`Inferred`** badge in the UI.
- Implemented per-IP sliding-window rate limiting (**10 requests/hour**) and a daily global LLM spend cap (**$4.50/day**).
- Built Zero-Key Evaluator Mode: when `GEMINI_API_KEY` and `OPENAI_API_KEY` are omitted, the app seamlessly disables external parsing (`Manual Mode`) while keeping one-click presets and manual row editing operational.

---

## Day 3 — Interactive Three-Step Calculator UI (`src/app/page.tsx`)

### Objectives
- Design a dark-gold, high-contrast engineering interface that guides users from plain-English input to an itemized savings breakdown in under 60 seconds.

### Engineering Work Completed
- **Hero Section:** Added value proposition copy, supported provider strip, and an interactive *Live Sample Audit* preview card (`$46,080/yr` projected savings).
- **Step 01 (AI Intake & Presets):** Added plain-English prompt input (`1,500` char limit), live `AI Intake: ON` status badge, and two one-click presets (*Support Bot + Nightly Tagger* and *Coding Assistant + RAG Search*).
- **Step 02 (Editable Workload Table):** Built inline controls for model selection, monthly request volume, input/output tokens, prefix cache percentage, batch eligibility, and frontier quality locks, paired with `Inferred` field indicators.
- **Step 03 (Savings Blueprint):** Displayed current vs. optimized monthly/annual spend, per-lever dollar savings, and shareable report generation.

---

## Day 4 — Stateless Shareable Reports (`/report/[id]`) & Dynamic OG Cards (`/api/og`)

### Objectives
- Enable instant team sharing via URL without requiring user authentication or database reads on report load.

### Engineering Work Completed
- Implemented Base64url snapshot encoding (`pb_...`) so every report URL encapsulates the full audit state deterministically.
- Built `/report/[id]` to decode snapshots safely and present annual savings, per-workload recommendations, and a one-click **Copy Shareable Report Link** action.
- Created `/api/og` using `ImageResponse` to dynamically render `1200×630` OpenGraph PNG summary cards for Slack, LinkedIn, and social link previews.

---

## Day 5 — Lead Capture (`POST /api/leads`) & Next.js 16 Build Hardening

### Objectives
- Persist executive implementation requests in Neon Serverless Postgres while maintaining graceful degradation when `DATABASE_URL` is absent.
- Resolve Next.js 16 production build constraints.

### Engineering Work Completed
- Integrated `@neondatabase/serverless` in `POST /api/leads` to store `email`, `company`, `report_id`, `estimated_annual_savings`, and `savings_tier` in the `leads` table.
- Wrapped dynamic parameter access on `/report/[id]` inside React `<Suspense>` boundaries to satisfy Next.js 16 production build rules (`next build`).
- Verified clean TypeScript compilation (`npx tsc --noEmit`), Vitest suite (`npm test`), and production bundle build (`npm run build`).

---

## Day 6 — Vercel Production Deployment, Gemini `503` Resilience & Live Verification

### Objectives
- Deploy PromptBill to Vercel production, eliminate serverless timeout and upstream `503` failures, and verify end-to-end persistence in Neon Postgres.

### Key Production Fixes & Verification
1. **Serverless Timeout & Env Whitespace Fix:** Exported `export const maxDuration = 60` on `/api/intake` so Vercel does not terminate requests at the default 10-second hobby limit, and applied `.trim()` to `GEMINI_API_KEY` and `OPENAI_API_KEY`.
2. **Multi-Pool Gemini Fallback & `503` Retry Logic:** Diagnosed upstream HTTP `503 UNAVAILABLE` demand spikes on `gemini-2.5-flash` via Vercel Runtime Logs. Added a `1200ms` retry on transient `503`/`429` responses and cascaded across distinct Gemini serving pools (`gemini-2.5-flash` → `gemini-2.5-flash-lite` → `gemini-2.5-pro` → `gemini-2.0-flash`).
3. **Public Incognito Verification:** Verified clean production domain routing (`https://promptbill-two.vercel.app`) and confirmed `/report/pb_...` links load publicly in incognito windows without Vercel authentication prompts.
4. **Live Neon Postgres Write Verification:** Submitted a live workload audit and lead capture form on production and verified the persisted row directly in the Neon `leads` table.
