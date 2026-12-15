# Product, Engineering & Reliability Metrics — PromptBill

**Live Production Environment:** [https://promptbill-two.vercel.app](https://promptbill-two.vercel.app)  
**Measurement Baseline:** Round 1 Production Release (December 2026)

---

## 1. North Star & Product Activation Funnel

PromptBill measures success by how quickly an engineering team moves from a rough description of LLM usage to a verified, shareable cost-reduction plan.

| Funnel Stage | User Action | Target Conversion | Instrumentation / Verification Source |
| :--- | :--- | :--- | :--- |
| **1. Landing → Audit Start** | Enters plain-English workload OR clicks a one-click sample preset | `>= 65%` of sessions | Client step progression (`Step 01` → `Step 02`) |
| **2. Intake → Calculation** | Reviews `Inferred` parameters and clicks **Calculate Savings Report** | `>= 80%` of builders | Deterministic engine execution (`Step 02` → `Step 03`) |
| **3. Report Share Rate** | Copies `/report/pb_...` link or previews `/api/og` card | `>= 35%` of reports | Share button interaction & `/api/og` request logs |
| **4. Executive Lead Capture** | Submits work email & company on `/report/[id]` for implementation plan | `>= 12%` of report views | Neon Postgres `leads` table (`COUNT(*)`) |

---

## 2. Core Customer Savings Benchmarks

Measured across representative multi-workload audits run through PromptBill's deterministic engine:

| Workload Archetype | Baseline Monthly Spend | Optimized Monthly Spend | Projected Annual Savings | Primary Optimization Levers |
| :--- | :--- | :--- | :--- | :--- |
| **E-Commerce Support + Nightly Tagging** (`85k` GPT-4o chats + `250k` Claude Sonnet 4 batch jobs) | `~$4,120 / mo` | `~$1,690 / mo` | `~$29,160 / yr` (`~59%` reduction) | Right-sizing batch tags + prefix caching on store policy prompt + 50% batch discount |
| **SaaS Copilot + Ticket Triage** (`95k` GPT-4o chats + `180k` Sonnet 4 nightly triage) | `~$3,890 / mo` | `~$1,740 / mo` | `~$25,800 / yr` (`~55%` reduction) | Shared system prompt caching + quality-safe triage model routing |
| **Fintech Compliance (Frontier-Locked)** (`45k` Claude Opus 4 audits, `80%` cached + `140k` Gemini 2.5 Pro summaries) | `~$8,450 / mo` | `~$4,610 / mo` | `~$46,080 / yr` (`~45%` reduction) | High-ratio regulatory prefix caching + routing summaries while keeping audits on frontier tier |
| **Internal HR FAQ Bot (Low-Spend)** (`3.5k` GPT-4o-mini queries) | `~$1.30 / mo` | `~$1.30 / mo` | `$0 / yr` (*Already Lean*) | Honest `<$50/mo` guardrail prevents unnecessary migration overhead |

---

## 3. System Latency, Reliability & Cost Guardrails

Operational metrics verified during Vercel production deployment (`promptbill-two.vercel.app`):

| Metric | Production Target | Observed / Configured Value | Notes |
| :--- | :--- | :--- | :--- |
| **Vercel Build & Install Time** | `< 60s` | `~11s` (`2s` install + `9s` Next.js 16 Turbopack build) | Verified in Vercel deployment logs |
| **Deterministic Calculation Latency** | `< 50ms` | `< 10ms` (client-side pure TypeScript) | Zero network round-trip required |
| **AI Intake Serverless Timeout** | `60s` max window | `maxDuration = 60` (`15s` per model attempt) | Prevents default 10s serverless termination |
| **Upstream `503` Recovery** | Automatic multi-pool failover | `1200ms` retry + 4-model Gemini cascade (`2.5-flash` → `2.5-flash-lite` → `2.5-pro` → `2.0-flash`) | Falls back gracefully to manual mode if all pools saturate |
| **Abuse & API Spend Protection** | Hard public ceiling | `10 requests / IP / hour` & `$4.50 / day` global LLM spend cap | Protects free-tier/production API keys on public URLs |
| **Shareable Report Load Time** | `< 500ms` | Stateless URL decoding (`pb_...`) with zero DB read latency | Publicly accessible in incognito sessions |
| **Lead Persistence Durability** | `100%` write capture when DB active | Verified live inserts into Neon Postgres `leads` table | Degrades cleanly to no-op if `DATABASE_URL` is omitted |

---

## 4. Code Quality & Verification Coverage

- **Unit Test Suite (`npm test`):** Validates token pricing lookups, sequential double-count-free lever compounding, prompt caching ratios, batch discounts, frontier quality locks, and `<$50/mo` honest assessments.
- **Type Safety (`npx tsc --noEmit`):** Strict TypeScript validation across API route handlers, Zod schemas, and UI components.
- **Production Bundle (`npm run build`):** Verified clean Next.js 16 App Router compilation with `<Suspense>` compliance on dynamic `/report/[id]` routes.