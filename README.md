# PromptBill — LLM API Spend & Optimization Calculator

![Next.js](https://img.shields.io/badge/Next.js-16-black?style=for-the-badge&logo=next.js)
![TypeScript](https://img.shields.io/badge/TypeScript-5-3178C6?style=for-the-badge&logo=typescript&logoColor=white)
![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-38B2AC?style=for-the-badge&logo=tailwind-css&logoColor=white)
![Neon Postgres](https://img.shields.io/badge/Neon-Postgres-00E699?style=for-the-badge&logo=postgresql&logoColor=black)
![Gemini API](https://img.shields.io/badge/Gemini-AI_Intake-4285F4?style=for-the-badge&logo=google&logoColor=white)

> **Live Demo:** [https://promptbill-two.vercel.app](https://promptbill-two.vercel.app)

**PromptBill** helps engineering and product teams audit their monthly LLM API spend and uncover concrete cost savings across **model routing**, **prompt caching**, and **batch processing**—without compromising output quality.

---

## Core Features

### 1. Plain-English AI Workload Intake (`/api/intake`)
- Describe multi-service LLM usage in plain English and automatically extract structured model IDs, monthly request volumes, input/output token estimates, prefix caching ratios, and batch eligibility.
- Automatically flags estimated parameters with **`Inferred`** badges so teams know which numbers came from their prompt versus smart defaults.

### 2. Zero-Key Evaluator Mode & Instant Presets
- Works out of the box with **zero API keys configured**—evaluators can test one-click sample presets (*Support Bot + Nightly Tagger* and *Coding Assistant + RAG Search*) or build and edit workload rows manually.

### 3. Deterministic Pricing & Savings Engine
- Separates natural-language LLM parsing from pure TypeScript cost math, applying verified per-token rates, prompt caching discounts, batch API pricing, and frontier quality guardrails.

### 4. Stateless Shareable Reports & Dynamic OG Cards (`/report/[id]`, `/api/og`)
- Encodes complete report snapshots into shareable `pb_...` URLs for instant team sharing without database reads on page load.
- Dynamically renders **`1200×630` OpenGraph PNG summary cards** for social and Slack previews.

### 5. Lead Capture with Neon Postgres (`/api/leads`)
- Persists submitted work emails, company names, report IDs, and estimated annual savings in Neon Serverless Postgres, while degrading gracefully when `DATABASE_URL` is omitted.

### 6. Built-In Cost & Abuse Guardrails
- Protects `/api/intake` with per-IP rate limiting (**10 requests/hour**) and an automated daily LLM spend cap (**$4.50/day**).

---

## Architecture & Engineering Decisions

- **Zero-Hallucination Cost Calculations:** LLMs are used strictly for structured entity extraction into a validated Zod schema. All dollar totals, savings tiers, and model recommendations are computed deterministically in TypeScript and covered by unit tests.
- **Resilient Multi-Pool Gemini Fallback:** The intake route (`maxDuration = 60`) automatically retries transient `503`/`429` spikes and cascades across separate Gemini serving pools (`gemini-2.5-flash` → `gemini-2.5-flash-lite` → `gemini-2.5-pro` → `gemini-2.0-flash`) with seamless fallback to manual entry during upstream demand surges.
- **Next.js 16 Streaming & Suspense Compliance:** Dynamic `/report/[id]` routes wrap runtime parameter decoding inside `<Suspense>` boundaries for clean builds and instant client hydration.

---

## API Reference

| Endpoint | Method | Description | Guardrails & Behavior |
| :--- | :--- | :--- | :--- |
| `/api/intake` | `POST` | Parses plain-English workload descriptions into structured JSON rows | IP rate limit (`10/hr`), `$4.50/day` spend cap, Zod schema validation |
| `/api/leads` | `POST` | Saves lead email, company, report ID, and savings tier to Neon Postgres | Graceful no-op fallback if `DATABASE_URL` is not configured |
| `/api/og` | `GET` | Renders a dynamic `1200×630` OpenGraph PNG summary card (`?id=...`) | Supports both `demo` and encoded `pb_...` report IDs |

---

## Getting Started

### 1. Clone & Install Dependencies

```bash
git clone [https://github.com/UdayrajRastogi-Dev/promptbill.git](https://github.com/UdayrajRastogi-Dev/promptbill.git)
cd promptbill
npm install
```

### 2. Configure Environment Variables (Optional)

Copy `.env.example` to `.env.local`:

```bash
cp .env.example .env.local
```

```env
DATABASE_URL=        # Neon Postgres connection string (optional)
GEMINI_API_KEY=      # Google AI Studio key for live plain-English workload parsing
OPENAI_API_KEY=      # Optional OpenAI fallback key
```

> **Note:** If all environment variables are left blank, PromptBill runs cleanly in manual and instant-preset mode.

### 3. Database Setup (Neon Postgres)

When `DATABASE_URL` is enabled, run this SQL once in your **Neon SQL Editor** to create the `leads` table:

```sql
CREATE TABLE IF NOT EXISTS leads (
  id SERIAL PRIMARY KEY,
  email TEXT NOT NULL,
  company TEXT,
  report_id TEXT NOT NULL,
  estimated_annual_savings NUMERIC(12, 2) NOT NULL,
  savings_tier TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
```

### 4. Start the Development Server

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser.

---

## Project Structure

```text
src/
├── app/
│   ├── api/
│   │   ├── intake/     # Plain-English workload parser with rate limiting & spend cap
│   │   ├── leads/      # Neon Postgres lead persistence endpoint
│   │   └── og/         # Dynamic 1200x630 OpenGraph summary card generator
│   ├── report/[id]/    # Shareable encoded savings report page
│   └── page.tsx        # Main interactive calculator & workload builder
└── lib/                # Deterministic pricing table, savings engine, schemas & tests
```

---

## Available Scripts

| Command | Description |
| :--- | :--- |
| `npm run dev` | Start the Next.js 16 development server |
| `npm test` | Run the Vitest unit test suite for pricing and savings calculations |
| `npm run build` | Build the production application bundle |