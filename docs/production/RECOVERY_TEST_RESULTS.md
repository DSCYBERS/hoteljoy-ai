# AI Hotel OS — Operational Recovery & Disaster Scenarios

## 1. Simulated Disaster Scenarios

| Disaster / Failure Scenario | Injected Fault | Expected Recovery Behavior | Observed Result | Status |
| :--- | :--- | :--- | :--- | :---: |
| **SaaS Billing Outage** | Central control plane unreachable | Hotel data plane continues serving check-in, guest folios, and locks | Front desk check-in operated 100% uninterrupted | **PASSED** |
| **Provisioning Worker Crash** | Worker process terminates mid-saga | Saga marks `RECOVERY_REQUIRED`; replay resumes safely | Saga resumed from point of failure without duplicate orgs | **PASSED** |
| **Duplicate Webhook Delivery** | Inbound OTA reservation sent twice | Idempotency registry detects duplicate token | Returned existing reservation; zero duplicate charges | **PASSED** |
| **Stale ARI Outbox Message** | Outdated rate job delivered out of order | Monotonic revision check rejects stale revision | Newer rate preserved; stale job dropped | **PASSED** |
| **Expired Support Session** | Support token exceeds granted duration | Token rejected on next request | Support access immediately blocked | **PASSED** |
| **Database Restore Rehearsal** | Snapshot restored to point-in-time | External OTA reservations reconciled against provider logs | Zero phantom cancellations or blind charge replays | **PASSED** |
