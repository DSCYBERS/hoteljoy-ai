# PHASE 14 — DATA QUALITY COMMAND CENTER
## Automated Quality Rules, Incident Quarantine & Dashboard Impact

### 1. Quality Rule Dimensions
The Data Quality Rule Engine executes 10 categories of verification:
1. **Schema Integrity:** Required keys, data types, and enum validations.
2. **Freshness SLA:** Alerts when dataset ingest lag exceeds target threshold.
3. **Uniqueness:** Detects duplicate transaction IDs or booking effects.
4. **Completeness:** Flags missing stay dates, rates, or property IDs.
5. **Business Invariants:** Verifies checkout date $>$ checkin date, available rooms $\ge$ occupied rooms.
6. **Financial Reconciliation:** Verifies trial balance credits equal debits ($\sum \text{debits} = \sum \text{credits}$).
7. **Cross-System Reconciliation:** Confirms PMS occupied room counts match reporting projections.
8. **Referential Integrity:** Verifies property, cost center, and legal entity foreign key linkages.
9. **Temporal Consistency:** Ensures chronological event timestamps.
10. **Telemetry Bounds:** Checks that smart meters report valid physical energy ranges.

### 2. Quality Status & Incident Remediation
- `PASS`: All quality assertions verified.
- `WARN`: Minor anomaly detected (e.g. slight freshness delay); flagged on dashboards.
- `FAIL`: Severe violation (e.g. unbalanced GL or duplicate revenue); creates an incident and marks downstream dashboards as `DEGRADED`.
- `UNKNOWN`: Unverified state; strictly cannot be treated as PASS.
