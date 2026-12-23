# PHASE 13 V2 — TEMPORAL EMPLOYMENT & EFFECTIVE DATING
## Immutable Historical Records, Corrections & Auditability

### 1. Dual-Timeline Architecture
Every employment attribute, compensation change, department assignment, and work policy is tracked using bi-temporal modeling:
- **Valid Time (Effective Period):** The span $[T_{\text{start}}, T_{\text{end}})$ during which the fact was true in the real world.
- **Transaction Time (Recorded Period):** The timestamp $T_{\text{recorded}}$ when the record was entered or modified in the database.

```
       Valid Time (When the contract / wage is active)
------------------------------------------------------------>
[ 2026-01-01              2026-06-30 ]  <- Version 1 ($20.00/hr)
              [ 2026-07-01          ... ]  <- Version 2 ($22.50/hr)

       Transaction Time (Audit log of database operations)
------------------------------------------------------------>
Recorded at 2025-12-15 10:00:00 (Initial Hire)
Recorded at 2026-06-20 14:30:00 (Mid-year Raise approved by HR)
```

### 2. Historical Evaluation Invariant
- Past payroll, overtime recalculations, or regulatory audits **must always evaluate against the policy and contract effective at the historical shift timestamp**, never against current updated values.
- **Never mutate historical approved timesheets or payroll batches in-place.** Corrections are modeled as new versioned adjustments with explicit source references.
