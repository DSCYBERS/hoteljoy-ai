# Phase 16: Enterprise Support Command Center & Ticketing Workflows

## Ticket Lifecycle & Priority Matrix
Support cases are managed according to contractual severity levels:
- **P1_CRITICAL**: Complete property outage, guest check-in halted, payment gateway failure (Target Response: 15 min, Resolution: 2 hrs).
- **P2_MAJOR**: Significant feature impairment (e.g. OTA ARI sync stalled, POS outlet down, no guest workaround; Response: 30 min, Resolution: 6 hrs).
- **P3_STANDARD**: Minor issue or cosmetic defect with operational workaround (Response: 2 hrs, Resolution: 24 hrs).
- **P4_LOW**: Informational inquiry, feature request, or minor configuration assistance (Response: 8 hrs, Resolution: 72 hrs).

## Lifecycle States
`OPEN` $\to$ `INVESTIGATING` $\to$ `AWAITING_APPROVAL` (if L2/L3 remediation needed) $\to$ `RESOLVED` $\to$ `CLOSED`.

## Auto-Routing & Escalations
1. Urgent incidents automatically assign on-call SREs and alert the dedicated Customer Success Manager (CSM).
2. Proactive synthetic alert cases are generated when Integration Operations detects circuit breaker trips.
3. Every state change produces an immutable event record in `fleet_support_case_events`.
