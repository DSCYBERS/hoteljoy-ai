# AI Hotel OS — Architecture Remediation Log

## 1. Remediation History

### Remediation 1 (DEF-01: Front Desk Readiness Enforced)
- **File**: `src/lib/operations/front-desk.server.ts`
- **Fix**: Integrated `RoomStateEngine.evaluateReadiness(room)` into `FrontDeskService.processCheckIn()`. Throws a detailed exception if room is `DIRTY` or `OUT_OF_SERVICE`.

### Remediation 2 (DEF-02: Folio Settlement Gate for Check-out)
- **File**: `src/lib/operations/front-desk.server.ts`
- **Fix**: Added unsettled folio balance check (`unsettledFolioBalanceCents > 0`) requiring full payment or explicit authorized corporate billing override before departure.

### Remediation 3 (DEF-03: Housekeeping Checklist Verification)
- **File**: `src/lib/operations/housekeeping.server.ts`
- **Fix**: Implemented checklist completion verification (`allChecked`) in `completeCleaningTask()`. Requires supervisor inspection for full readiness.

### Remediation 4 (DEF-04: Bank Fraud Defense & MFA)
- **File**: `src/lib/saas2/payment-and-bank-fraud.server.ts`
- **Fix**: Implemented `executeBankChange()` with mandatory `mfaVerified: true`, `freshLoginVerified: true`, and role restriction (`hotel_owner` or `accountant`). AI agent attempts are rejected.

### Remediation 5 (DEF-05: POS to Folio Direct Charge Integration)
- **File**: `src/lib/operations/restaurant-pos.server.ts`
- **Fix**: Added `applyPayment('ROOM_CHARGE')` posting order total plus statutory GST directly to the PMS reservation's unified guest folio.

### Remediation 6 (DEF-06: Cross-Tenant Scoping Enforcement)
- **File**: `src/lib/hospitality-engine/hospitality-day-flow.server.ts`
- **Fix**: Implemented `assertTenantScoping()` verifying caller's authorized `propertyIds` against the target entity before returning records.

### Remediation 7 (DEF-07: Reseller Privacy Quarantine)
- **File**: `src/lib/saas2/reseller-and-enterprise.server.ts`
- **Fix**: Added `assertResellerAccessBoundary()`, rejecting reseller access to `GUEST_PII`, `BANK_ACCOUNT`, and `CASH_REGISTER`.
