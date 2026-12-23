# Phase 16 V2: Multi-Property Fleet Health 2.0 & Telemetry Projections

## Dimension-Specific Health Decomposition
Fleet health decomposes composite health into 9 distinct operational dimensions:
1. `INFRASTRUCTURE_HEALTH`: Server P95 latency, CPU/memory, network egress.
2. `BOOKING_INTEGRITY`: Direct and PMS reservation creation success rates.
3. `OTA_CONNECTIVITY`: Queue ages, delivery latency, and booking inbox lag.
4. `FINANCIAL_INTEGRITY`: Ledger posting balance, night audit variance, payout reconciliation.
5. `GUEST_ACCESS_HEALTH`: Pre-check-in completion rate, door lock key dispatch latency.
6. `WORKFORCE_SERVICE_HEALTH`: Shift clock-in heartbeat freshness and roster sync.
7. `SECURITY_HEALTH`: MFA enforcement rate, active JIT sessions, authorization failures.
8. `RECOVERY_READINESS`: Availability of verified rollback snapshots and tested runbooks.
9. `SUPPORT_READINESS`: Open P1/P2 case backlog and on-call engineer availability.

## Critical Invariant
- **No Masking of Critical Defects**: If `BOOKING_INTEGRITY` or `FINANCIAL_INTEGRITY` is degraded, high infrastructure uptime cannot produce an overall `HEALTHY` classification.
- **Missing Data = UNKNOWN**: Telemetry gaps cannot be inferred as healthy steady-state.
