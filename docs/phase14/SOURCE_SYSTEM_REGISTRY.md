# PHASE 14 — CANONICAL SOURCE SYSTEM REGISTRY
## Authoritative Domain Mapping, Dataset Identifiers & Ownership

### 1. Authoritative Domain Catalog
Phase 14 catalogs authoritative source systems across the enterprise, preventing conflicting definitions and duplicate operational records:

| Domain | Authoritative Subsystem | Primary Data Entities | Ingestion Method | Target Freshness |
| :--- | :--- | :--- | :--- | :--- |
| **RESERVATIONS** | Phase 1 PMS / CRS | Stays, Room Allocations, Cancellations | Transactional Outbox | $\le 60\text{ seconds}$ |
| **DISTRIBUTION** | Phase 2 OTA Hub | Channel Syncs, Commission Rates | Event Stream | $\le 5\text{ minutes}$ |
| **REVENUE** | Phase 3 Pricing Engine | Rate Plans, Demand Curves, Bar Rates | Batch Snapshot | $\le 15\text{ minutes}$ |
| **OPERATIONS** | Phase 4 Housekeeping/Front Desk | Room Turnarounds, Check-in Durations | Outbox Events | $\le 2\text{ minutes}$ |
| **POS & F&B** | Phase 4 Counter POS & KDS | Orders, Covers, Table Turnovers | Event Stream | $\le 60\text{ seconds}$ |
| **INFRASTRUCTURE** | Phase 10 Smart Building Edge | Chiller/HVAC Telemetry, Energy kWh | Edge Gateway Sync | $\le 5\text{ minutes}$ |
| **FINANCE** | Phase 11 General Ledger | Journal Entries, Trial Balances, Folios | Read-Only Projection | $\le 5\text{ minutes}$ |
| **GUEST** | Phase 12 Guest Experience Cloud | Verified ID, Digital Check-ins, Feedback | Event Stream | $\le 60\text{ seconds}$ |
| **WORKFORCE** | Phase 13 HCM & Workforce OS | Roster Shifts, Clock Events, Payroll Lines | Outbox Events | $\le 5\text{ minutes}$ |

### 2. Dataset Metadata Standard
Every registered data product contains:
- `datasetId`: Unique canonical namespace (e.g. `pms.reservations.v2`).
- `owningTeam`: Responsible engineering & business unit.
- `classification`: `PUBLIC`, `INTERNAL`, `CONFIDENTIAL`, `RESTRICTED`, `HIGHLY_RESTRICTED`.
- `schemaVersion`: Semver string tracking backward-compatible and breaking evolutions.
- `permittedDownstreamUses`: Explicit scopes defining whether the dataset can be used in executive dashboards, AI models, or external reports.
