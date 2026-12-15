# Automated & Manual Test Suite

PromptBill runs **14 automated Vitest unit tests** in CI (`.github/workflows/ci.yml`) on every push and pull request alongside `npm run lint` and `npx tsc --noEmit`.

## 1. Automated Unit Tests (`npm test`)
### `src/__tests__/cost-engine.test.ts` (6 Tests)
1. **Baseline Spend Calculation:** Verifies exact monthly dollar math (`requests * tokens / 1M * price`) for `openai/gpt-4o`.
2. **Quality Guardrail (`must_stay_frontier`):** Confirms frontier-locked workloads never downgrade to lower-tier models.
3. **Sequential Waterfall & Zero Double-Counting:** Verifies that `downgrade + caching + batch + routing + committedCapacity` equals `totalCurrentMonthly - totalOptimizedMonthly` to the cent.
4. **Prompt Caching Discount Math:** Confirms Anthropic's 90% cache read discount applies only to `repeatedPrefixRatio * 0.95` hit rate.
5. **High-Savings Branch (`>$1,000/mo`):** Verifies `savingsTier === 'high_savings'` triggers Meterline committed-capacity onboarding.
6. **Already-Efficient Branch (`<$50/mo`):** Verifies `savingsTier === 'already_efficient'` triggers the honest no-migration callout.

### `src/__tests__/intake-schema.test.ts` (5 Tests)
7. **Valid Structured Output & `inferredFields`:** Confirms valid multi-line LLM JSON parses cleanly and preserves `Inferred` field tags.
8. **Hallucinated Model Rejection:** Blocks unknown model IDs (e.g., `openai/gpt-99-ultra`) via Zod `.refine()`.
9. **Out-of-Range Ratios & Negative Tokens:** Rejects `repeatedPrefixRatio > 1` or negative request counts.
10. **Malformed / Empty Payloads:** Rejects `null`, strings, or `{ lines: [] }`.
11. **Abuse Input Length Ceiling:** Enforces the `1,500`-character limit on plain-English intake requests.

### `src/__tests__/report-share.test.ts` (3 Tests)
12. **URL Slug Round-Trip Determinism:** Encodes workloads into `pb_...` slugs, decodes them back, and confirms identical monthly and annual savings.
13. **Built-In Demo Report Resolution:** Verifies `/report/demo` resolves reliably.
14. **Tampered Slug Rejection:** Rejects corrupted Base64 strings or injected unknown model IDs.

## 2. Manual End-to-End Verification Checklist
- [x] **Plain-English AI Intake + Fallback:** Tested sample prompts, `Inferred` badge editing, AI OFF toggle, and graceful fallback to manual form when API keys are unset.
- [x] **Browser Persistence:** Reloaded `/` after editing workload lines and verified `localStorage` (`promptbill_workload_lines_v1`) restores all inputs.
- [x] **Shareable Report & Dynamic OG Image:** Opened `/report/demo` and generated `/report/pb_...` links in an incognito window; verified `/api/og?id=demo` renders the 1200×630 PNG summary card.
- [x] **Lead Capture Validation:** Submitted valid and invalid emails on `/api/leads` and verified confirmation states.
