# PHASE 14 — GRC CONTROL LIBRARY & CONTINUOUS MONITORING
## NIST CSF 2.0 Mapping, Automated Evidence Collection & Risk Register

### 1. Control Framework Integration
Controls are mapped to **NIST Cybersecurity Framework 2.0** core functions:
- **IDENTIFY (ID):** Asset management, software dependencies, risk assessment.
- **PROTECT (PR):** Identity management & MFA, zero-trust RBAC, data encryption at rest and in transit.
- **DETECT (DE):** Continuous telemetry monitoring, data quality anomalies, unauthorized queries.
- **RESPOND (RS):** Incident playbooks, quarantine automation, stakeholder escalations.
- **RECOVER (RC):** Backup verification, restore testing, business continuity failover.

### 2. Control Evaluation Invariants
- Status values: `PASS`, `FAIL`, `PARTIAL`, `EVIDENCE_EXPIRED`, `NOT_TESTED`, `NOT_APPLICABLE`.
- **Hard Rule:** `NOT_TESTED` or missing evidence **can never be marked as `PASS`**.
- Continuous automated tests query real system state (e.g. verifying that 100% of admin users have active MFA, that backups completed in the last 24h).
