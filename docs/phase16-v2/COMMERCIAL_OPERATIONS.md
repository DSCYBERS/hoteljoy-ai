# Phase 16 V2: Safe Commercial Operations & Billing Continuity

## Operational Separation of Ledgers
1. **SaaS Revenue vs. Hotel Operating Revenue**:
   - SaaS subscription MRR/ARR is managed in the Commercial Operations plane.
   - Hotel guest transactions and vendor AP/AR are managed in Phase 11 General Ledger.
   - SaaS subscription fees are NEVER deducted directly from guest deposits or escrow folios.

## Safe Billing Failure Lifecycle
- **Failed Payment Attempt**: Dispatches soft billing retry notifications.
- **Overdue Balance (Day 16-30)**: Administrative banners in corporate management portal.
- **Grace Period (Day 31-45)**: Restricted module additions; all current operations intact.
- **Frozen Status (Day 46+)**:
  - Management configuration changes and rate modifications are suspended.
  - **NON-NEGOTIABLE SAFETY INVARIANT**: Front-desk guest check-in lookup and room key generation remain FULLY PERMITTED to safeguard guest safety and hotel occupancy continuity.
