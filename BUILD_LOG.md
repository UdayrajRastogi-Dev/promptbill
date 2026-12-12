## Day 1
2026-12-11
**Hours worked:** 2
**Shipped today:** Initialized PromptBill (Next.js App Router + TypeScript + Tailwind + Vitest), scaffolded all required docs and routes, configured GitHub Actions CI, and added the 6-provider pricing catalog with an integrity test.
**Learned:** Resolved a peer dependency conflict between Vitest v5 and `@types/node` v20 by upgrading `@types/node` to v22.
**Stuck on:** None
**Tomorrow:** Build the deterministic cost engine (`src/lib/cost-engine.ts`) with non-double-counting lever order and write 5+ unit tests.

## Day 2
2026-12-12
**Hours worked:** 2.5
**Shipped today:** Built the deterministic cost engine (`src/lib/cost-engine.ts`) with strict sequential waterfall lever math (downgrade → caching → batch → routing → 20% Meterline committed capacity), wrote 6 automated Vitest unit tests including a non-double-counting proof, and documented task-wise model quality tiers in `MODEL_TIERS.md`.
**Learned:** Applying prompt caching on the recommended model rather than the replaced model prevents inflated savings estimates; clamping savings and sequencing batch after caching keeps totals mathematically consistent.
**Stuck on:** None
**Tomorrow:** Build the multi-line workload input form with `localStorage` persistence and the Plain-English AI intake endpoint with Zod schema validation, rate limiting, and manual fallback.