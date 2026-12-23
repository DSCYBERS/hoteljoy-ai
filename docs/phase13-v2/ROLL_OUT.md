# PHASE 13 V2 — ROLL-OUT & RELEASE GOVERNANCE
## Progressive Release Stages & Operational Safety

### 1. Release Modes
- `DISABLED`: Workforce V2 features inert.
- `SYNTHETIC_TEST` (Default): All features active using synthetic hotel group datasets.
- `READ_ONLY_HR`: Live read-only access to employee directory and schedules.
- `SCHEDULING_PILOT`: Roster creation and shift marketplace enabled on pilot properties.
- `ATTENDANCE_PILOT`: Web clock and hardware terminal ingestion enabled.
- `PAYROLL_EXPORT_PILOT`: Idempotent payroll batch exports enabled with dry-run provider integration.
- `PROPERTY_PRODUCTION`: Full single-property live operational deployment.
- `MULTI_PROPERTY_PRODUCTION`: Group-wide cross-property relief and consolidated labor analytics active.

### 2. Operational Rollback Protocols
If critical data discrepancies occur during payroll export or schedule publishing, systems fall back to previous verified immutable versions without data loss.
