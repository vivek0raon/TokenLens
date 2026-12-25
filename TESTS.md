# Automated Tests

All tests use **Vitest** and run via:

```bash
npm test
```

## Test Suite (8 Tests Total)

### 1. `tests/cost-engine.test.ts` (5 tests)
1. **Standard monthly cost math:** Verifies `computeStandardMonthlyCost` against exact published per-token rates (`gpt-4o` at 100k requests × 1,000 in / 500 out = `$750.00`).
2. **Quality-tier downgrade filtering:** Verifies `optimizeWorkloadLine` respects `"must_stay_frontier"`, `"good_enough"`, and `"cheapest_that_works"` when selecting `recommendedModel`.
3. **No double-counting & dollar conservation proof:** Verifies on a heavy `claude-opus-5.5` workload with 80% repeated prefix and 50% batchable traffic that:
   - `finalMeterlineMonthlyCost + downgradeSavings + cachingSavings + batchSavings + routingSavings + committedSavings === currentMonthlyCost`
   - `cachingSavings` is evaluated on `recommendedModel`, not `claude-opus-5.5`.
4. **Unsupported lever gating:** Verifies that a Groq `llama-3.1-8b-instant` workload with 70% prefix and 90% batchable traffic yields `$0` for downgrade, caching, batch, and routing, and applies only the 20% Meterline committed discount.
5. **Multi-line aggregation:** Verifies `optimizeWorkload` aggregates headline monthly/annual savings and lever totals across multiple workload lines.

### 2. `tests/intake-schema.test.ts` (3 tests)
6. **Valid LLM intake JSON:** Verifies `validateAndNormalizeIntake` accepts valid structured JSON and preserves `inferredFields`.
7. **Malformed LLM output rejection:** Verifies invalid providers, empty labels, negative request counts, and `>100%` prefix percentages are cleanly rejected.
8. **Unknown `modelId` fallback:** Verifies that an unrecognized legacy `modelId` falls back to the provider's flagship model and appends `"modelId"` to `inferredFields`.
