# Phase 16: 15-State Tenant Lifecycle Engine

## State Machine Specification
Every hotel group or single-property customer transitions through a deterministic 15-state lifecycle model:

1. `LEAD_PROSPECT`: Initial evaluation and customer record setup.
2. `EVALUATION_TRIAL`: Sandboxed access with simulated hardware and dummy data.
3. `CONTRACT_NEGOTIATION`: Commercial subscription selection and tier agreement.
4. `PROVISIONING_QUEUED`: Asynchronous resource provisioning request enqueued.
5. `PROVISIONING_ACTIVE`: Dedicated database schemas, queue partitions, and encryption keys allocated.
6. `ONBOARDING_IN_PROGRESS`: Room inventory, rate plans, staff roles, and hardware mapping.
7. `PHASE15_GATE_VERIFYING`: Independent verification by Phase 15 Production Assurance Authority.
8. `LIVE_OPERATIONAL`: Fully activated hotel running live reservations and guest check-ins.
9. `ACTIVE_HEALTHY`: Standard steady-state operational health with high SLO compliance.
10. `UNDER_SUPERVISION`: Property experiencing telemetry anomalies or degraded integration signals.
11. `PAYMENT_DELINQUENT`: Invoices overdue; soft warning grace period enabled.
12. `SUSPENDED_GRACE`: Non-payment grace expired; administrative access limited, front desk protected.
13. `FROZEN_RESTRICTED`: System writes blocked; read-only fallback preserved for guest safety.
14. `OFFBOARDING_SCHEDULED`: Contractual end; automated data export packaging and credential revocation.
15. `TERMINATED_ARCHIVED`: Cryptographic keys retired; records archived according to statutory retention policy.

## Transition Guard Rules
- Transition to `LIVE_OPERATIONAL` is strictly disallowed if `PHASE15_GATE_VERIFYING` fails.
- Transition to `FROZEN_RESTRICTED` preserves read-only access for front desk staff to honor already checked-in guests.
- Transition to `TERMINATED_ARCHIVED` requires verified export package checksum and completion of data purge tasks.
