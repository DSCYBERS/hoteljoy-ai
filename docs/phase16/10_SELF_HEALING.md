# Phase 16: Deterministic Self-Healing & Runbook Risk Classification

## Remediation Risk Taxonomy (L0–L4)

| Level | Classification | Authorization Requirement | Example Actions |
|-------|----------------|---------------------------|-----------------|
| **L0** | Read-Only Diagnostic | Autonomous (Zero-Approval) | Health probe, log tailing, TLS certificate expiry check, DLQ depth inspection |
| **L1** | Pre-approved Low-Risk | Autonomous with Rate Limits | Flush ephemeral Redis cache, restart isolated stateless worker pod, re-poll stuck webhook queue |
| **L2** | Supervised Remediation | Single Human Supervisor Approval | Trip/reset integration circuit breaker, re-sync ARI partition, trigger failover gateway |
| **L3** | High-Risk Operational | Two-Person Rule (SRE Lead + Customer Ops) | Force schema rollback, bulk re-process historical ledger events, tenant network re-routing |
| **L4** | Strictly Prohibited | Automation Banned | Autonomous guest refunds, automated master room unlocks, live rate overrides, table drops |

## Precondition & Rollback Verification
Before any L1-L3 runbook is executed:
1. **Simulation Run**: The runbook executes in dry-run mode to verify preconditions and expected blast radius.
2. **Rollback Snapshot**: An idempotent rollback script and system state snapshot must exist before invocation.
3. **Post-execution Health Check**: Automated health checks verify recovery within 60 seconds; failure triggers instant rollback.
