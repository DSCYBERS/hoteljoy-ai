# Phase 4: Hotel Operations — Test Matrix & QA Coverage

## 1. 25 Critical Operational Test Cases

| Case # | Description | Target Subsystem |
|---|---|---|
| **TC-01** | Guest checkout creates housekeeping task | Front Desk $\to$ Housekeeping |
| **TC-02** | Cleaning completion requires supervisor inspection | Housekeeping |
| **TC-03** | Dirty rooms cannot be checked into | Room State Engine |
| **TC-04** | Room maintenance outage blocks occupancy | Maintenance $\to$ Inventory |
| **TC-05** | Returning room to service does not duplicate inventory | Inventory & CRS |
| **TC-06** | Direct booking & OTA booking consistency during operations | Channel Manager $\to$ PMS |
| **TC-07** | POS orders create persistent KOT tickets | Restaurant $\to$ KDS |
| **TC-08** | Duplicate POS submissions create no duplicate order | Restaurant POS |
| **TC-09** | Order cancellation handles prepared items safely | Kitchen Display System |
| **TC-10** | Room service validates active guest stay | Room Service $\to$ PMS |
| **TC-11** | Room-service charge posts exactly once to folio | Folio & Accounting |
| **TC-12** | Guest QR access cannot expose another stay | Guest Experience Portal |
| **TC-13** | Folio balances reconcile after payment | Billing & Folio |
| **TC-14** | Stock issue updates balance correctly | Stores & Inventory |
| **TC-15** | Duplicate stock movements are rejected | Stores & Inventory |
| **TC-16** | Cross-property staff access is rejected | Multi-Tenant RBAC |
| **TC-17** | Staff cannot exceed assigned permissions | RBAC & Roles |
| **TC-18** | Guest service requests route to correct department | Guest Portal $\to$ Staff |
| **TC-19** | AI tools cannot bypass authorization | AI Operations Supervisor |
| **TC-20** | Workers recover safely after system restart | Outbox & Job Queue |
| **TC-21** | SSE reconnect refreshes authoritative data | Real-time Operations |
| **TC-22** | Hotel remains operational when AI is disabled | Fault Tolerance |
| **TC-23** | OTA downtime does not stop internal hotel tasks | Resilient PMS |
| **TC-24** | Backup and restore preserve operational transactions | Disaster Recovery |
| **TC-25** | All key operational actions produce audit records | Compliance & Audit |
