# System Architecture — PromptBill

**Live Production Deployment:** [https://promptbill-two.vercel.app](https://promptbill-two.vercel.app)  
**Repository:** [https://github.com/UdayrajRastogi-Dev/promptbill](https://github.com/UdayrajRastogi-Dev/promptbill)

---

## 1. Architectural Overview & Design Principles

PromptBill is built around four core engineering principles designed to make LLM cost auditing fast, accurate, safe to host publicly, and friction-free for evaluators:

1. **Zero-Hallucination Financial Math:** Large Language Models are used *exclusively* for natural-language entity extraction into a strict Zod schema. Every dollar calculation, token multiplier, prompt-caching discount, batching discount, and model-routing recommendation is executed deterministically in pure TypeScript (`src/lib/`).
2. **Stateless Shareable Report Snapshots:** Calculated audit reports are serialized into self-contained `pb_...` URL tokens. Any stakeholder or evaluator can open `/report/pb_...` in an incognito window with zero database read latency and zero authentication friction.
3. **Zero-Key Evaluator Mode:** The application runs out of the box with no environment variables configured. Evaluators can test one-click workload presets or edit rows manually without needing a Gemini, OpenAI, or Neon Postgres key.
4. **Graceful Degradation Under Upstream Failures:** Upstream LLM spikes (`503` / `429`) or missing database credentials never block the core user journey.

---

## 2. End-to-End System Flow

```text
+-------------------------------------------------------------------------+
|                        Client UI (src/app/page.tsx)                     |
|  - Step 01: Plain-English Prompt Input OR One-Click Sample Presets      |
|  - Step 02: Editable Workload Rows + "Inferred" Parameter Badges        |
|  - Step 03: Interactive Savings Breakdown & Lever Toggles               |
+------------------------------------+------------------------------------+
                                     |
          +--------------------------+--------------------------+
          | (Optional: Plain-English Intake)                    | (Deterministic Calculation)
          v                                                     v
+----------------------------------------------+   +---------------------------------------+
|         POST /api/intake (Serverless)        |   |   Deterministic Engine (src/lib/)     |
|  - Input length check (<= 1,500 chars)       |   |  - Verified model token pricing table |
|  - Per-IP rate limiter (10 requests / hour)  |   |  - Double-count-free lever stacking:  |
|  - Global daily spend guard ($4.50 / day)    |   |      1. Quality-safe model routing    |
|  - Multi-pool Gemini fallback + 503 retry:   |   |      2. Prompt prefix caching         |
|      gemini-2.5-flash                        |   |      3. Async batch processing        |
|      -> gemini-2.5-flash-lite                |   |  - Frontier quality guardrails        |
|      -> gemini-2.5-pro                       |   +-------------------+-------------------+
|      -> gemini-2.0-flash                     |                       |
|  - Zod schema validation + inferred flags    |                       v
+----------------------------------------------+   +---------------------------------------+
                                                   |    Stateless Report Snapshot (pb_...) |
                                                   |  - Encoded into URL query/path token  |
                                                   |  - GET /report/[id] (Public SSR/CSR)  |
                                                   |  - GET /api/og?id=... (1200x630 PNG)  |
                                                   +-------------------+-------------------+
                                                                       |
                                                                       | (Optional Lead Capture)
                                                                       v
                                                   +---------------------------------------+
                                                   |         POST /api/leads               |
                                                   |  - Zod payload validation             |
                                                   |  - Neon Serverless Postgres (`leads`) |
                                                   |  - No-op fallback if DATABASE_URL=="" |
                                                   +---------------------------------------+
```

---

## 3. Module & Directory Responsibilities

| Path | Layer | Responsibility |
| :--- | :--- | :--- |
| `src/app/page.tsx` | Frontend