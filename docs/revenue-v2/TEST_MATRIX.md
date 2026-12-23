# Revenue Command Center V2 — Quality Assurance & Test Matrix

## 1. Test Categories & Verification Scope

| Category | Description | Verification Tools |
|---|---|---|
| **A. Tenancy & Isolation** | Cross-tenant query blocking, unauthorized property access prevention | Vitest unit/integration |
| **B. Financial Arithmetic** | Sellable inventory exclusion (OOS), ADR denominator integrity, Net RevPAR | Vitest mathematical unit tests |
| **C. Forecasting & Pickup** | P10/P50/P90 bands, sparse data handling, booking curve monotonicity | Vitest simulation tests |
| **D. Opportunity Scanner** | Detection logic for all 14 revenue opportunity categories | Vitest pattern tests |
| **E. Risk Classification** | Deterministic tiering (LOW, MED, HIGH, CRITICAL) against edge cases | Vitest rule engine tests |
| **F. Approval State Machine**| Four-Eyes enforcement, self-approval denial, timeout expiration | Vitest state machine tests |
| **G. Safe Execution Engine**| Concurrency locks, version increment, idempotency replay prevention | Vitest transaction tests |
| **H. AI Copilot Guardrails** | Prompt-injection sanitization, tool capability boundary enforcement | Vitest security tests |

---

## 2. Automated Test Execution Commands
- Run complete test suite: `npx vitest run`
- Run revenue specific tests: `npx vitest run tests/revenue-`
- TypeScript compilation check: `npm run build`
