# AI Hotel OS — Production Remediation Log

## 1. Technical Remediation Actions

### Remediation PROD-DEF-01: Physical Room Readiness Defense
- **File**: `src/lib/operations/front-desk.server.ts`
- **Correction**: Integrated `RoomStateEngine.evaluateReadiness(room)`. Check-in into uninspected or dirty rooms is blocked with an explicit error detailing blockers.

### Remediation PROD-DEF-02: Zero-Balance Departure Gate
- **File**: `src/lib/operations/front-desk.server.ts`
- **Correction**: Added unsettled folio balance check (`unsettledFolioBalanceCents > 0`). Check-out is blocked unless the balance is settled or authorized for corporate direct billing.

### Remediation PROD-DEF-03: 5-Point Housekeeping Checklist
- **File**: `src/lib/operations/housekeeping.server.ts`
- **Correction**: Implemented checklist verification requiring all 5 cleaning items to be checked before the room status can become `CLEAN`.

### Remediation PROD-DEF-04: Bank Fraud Defense & MFA Step-Up
- **File**: `src/lib/saas2/payment-and-bank-fraud.server.ts`
- **Correction**: Required `mfaVerified: true`, `freshLoginVerified: true`, and role restriction (`hotel_owner` or `accountant`). Direct AI agent or plugin attempts are rejected.

### Remediation PROD-DEF-05: POS to Folio Direct Charge Integration
- **File**: `src/lib/operations/restaurant-pos.server.ts`
- **Correction**: Implemented `applyPayment('ROOM_CHARGE')`, automatically appending order items plus 5% F&B GST to the active guest folio.

### Remediation PROD-DEF-06: Strict Cross-Tenant Scoping
- **File**: `src/lib/hospitality-engine/hospitality-day-flow.server.ts`
- **Correction**: Added `assertTenantScoping()` on all reservation and property lookups, throwing `Cross-Tenant Access Violation` if property ID is outside caller authorized scopes.

### Remediation PROD-DEF-07: Reseller Data Quarantine
- **File**: `src/lib/saas2/reseller-and-enterprise.server.ts`
- **Correction**: Enforced `assertResellerAccessBoundary()`, rejecting reseller access to guest PII, cash registers, or bank settlement accounts.

### Remediation PROD-DEF-08: Inbound Webhook Deduplication
- **File**: `src/lib/production/production-engine.server.ts`
- **Correction**: Added idempotency key registry in `commitInboundOtaReservation()`. Duplicate incoming callbacks return existing records without duplicating charges.

### Remediation PROD-DEF-09: Control-Plane Outage Isolation
- **File**: `src/lib/saas2/entitlement-and-metering.server.ts`
- **Correction**: Ensured local caching of operational capabilities. In-house front desk, reservations, and smart locks continue functioning during upstream billing dashboard outages.
