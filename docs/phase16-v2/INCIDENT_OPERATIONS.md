# Phase 16 V2: Causal Incident Correlation & Incident Command Automation

## Incident Correlation Engine
When alerts fire across multiple properties, the correlation engine links them by:
- Common external provider (e.g. Booking.com API degradation).
- Common cloud deployment region (e.g. US_EAST network partition).
- Coincident deployment version artifact.

### Causal Classification
- `CORRELATED`: Events occurring in temporal proximity without proven linkage.
- `SUSPECTED_COMMON_CAUSE`: Common dependency identified, undergoing validation.
- `VERIFIED_COMMON_CAUSE`: Mathematical or architectural proof of singular root cause.

## Incident Command Protocols
- **Command Structure**: `INCIDENT_COMMANDER`, `TECHNICAL_LEAD`, `CUSTOMER_COMMUNICATION_LEAD`, `SUPPORT_COORDINATOR`.
- **Milestone Invariants**:
  - `SYSTEM_RECOVERED`: Technical infrastructure operational.
  - `BUSINESS_RECONCILED`: All pending bookings and financial batches reconciled.
  - An incident CANNOT be closed if business reconciliation remains incomplete!
