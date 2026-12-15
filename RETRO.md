# Project Retrospective — PromptBill by Meterline

## What Worked Well
1. **Strict Separation of AI Intake vs. Deterministic Pricing Math:** Keeping the LLM confined strictly to parsing plain English into a Zod-validated schema—while running all pricing, quality tiers, and waterfall savings in deterministic TypeScript—made the results trustworthy, instant, and 100% unit-testable.
2. **Stateless URL-Encoded Shareable Reports (`pb_...`):** Encoding compact workload parameters into URL-safe Base64 slugs meant public `/report/[id]` links and dynamic `/api/og` preview cards worked zero-latency without requiring external database infrastructure or risking broken links.
3. **Sequential Waterfall Math:** Computing savings step-by-step on the remaining spend after each lever eliminated the double-counting bug common in cloud/AI cost calculators.

## What Surprised Us & Trade-Offs Made
- **Next.js 16 Prerender & React 19 Linter Strictness:** Calling `Date.now()` during initial client state initialization triggered a Next.js 16 blocking-prerender error, and mutating refs during render triggered `react-hooks/refs`. Moving dynamic IDs into event handlers and ref syncs into `useEffect` resolved both cleanly.
- **In-Memory Rate Limiting vs. Distributed Store:** For single-instance deployment, an in-memory per-IP rate limiter + `$4.50/day` spend cap keeps infrastructure simple and well below the `$5/day` ceiling. In multi-region production, this should move to Upstash Redis.

## What We Would Build Next (v2)
1. **Direct Usage CSV / API Key Read-Only Import:** Allow teams to upload an OpenAI/Anthropic usage export CSV to auto-populate token distributions with 100% accuracy.
2. **Live Provider Pricing Sync Pipeline:** Add a scheduled GitHub Action that checks provider pricing pages weekly and opens a PR if token rates change.
3. **Persistent Lead & Analytics Dashboard:** Back `/api/leads` with Postgres/Supabase and track share-link conversion funnels per cohort.
