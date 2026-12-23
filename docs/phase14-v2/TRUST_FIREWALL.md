# Phase 14 V2: Data Trust Firewall & 7-Stage Validation Pipeline

### 1. The 7-Stage Data Trust Pipeline
Before data reaches an executive dashboard, AI analyst, or published board report, it passes through 7 verifiable control gates:

```
[1. CAPTURE] ──> [2. VALIDATE] ──> [3. RECONCILE] ──> [4. CLASSIFY]
                                                              │
[8. TRACK]   <── [7. PUBLISH]  <── [6. ASSESS]    <── [5. CALCULATE]
```

1. **Capture**: Read an approved domain event or reporting snapshot from authoritative hotel services.
2. **Validate**: Check schema conformance, tenant ownership, source version, business dates, and currencies.
3. **Reconcile**: Verify transactional counts and financial totals against authoritative source snapshots.
4. **Classify**: Assign data sensitivity tier (`PUBLIC` to `HIGHLY_RESTRICTED`), residency region, and permitted consumers.
5. **Calculate**: Apply versioned semantic metric formulas using exact minor unit arithmetic.
6. **Assess Trust**: Assign overall trust level:
   - `VERIFIED`: Passed all validations and reconciliations.
   - `PROVISIONAL`: Reconciled within soft tolerance; acceptable for internal operational pacing.
   - `DEGRADED`: Data freshness delayed or secondary non-critical reconciliation pending.
   - `STALE`: Source update age exceeds contract SLA.
   - `BLOCKED`: Critical failure (e.g. trial balance debits != credits, unmapped legal entity).
   - `UNKNOWN`: Ingestion incomplete or unassessed.
7. **Publish**: Release only results meeting strict policy gates. Fail-closed for board reporting.
8. **Track**: Persist OpenLineage trace, cryptographic calculation hash, and snapshot reference.

### 2. Fail-Closed Invariant
If the General Ledger is incomplete or trial balance is unbalanced ($\sum \text{debits} \ne \sum \text{credits}$), GOPPAR cannot be published as `VERIFIED`. The system must display the metric as `BLOCKED` or `PROVISIONAL` with an actionable explanation.
