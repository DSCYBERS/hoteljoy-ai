# PHASE 13 V2 — PAYROLL RECONCILIATION & INTEGRITY NETWORK
## Source-to-Export Audit Trails, Reconciliation States & Financial Invariants

### 1. End-to-End Traceability Chain
Every payable line item must be traceable back to original legal and operational source records:

$$\text{Employment Contract} \longrightarrow \text{Active Pay Policy} \longrightarrow \text{Verified Timesheet} \longrightarrow \text{Approved Adjustments} \longrightarrow \text{Payroll Input Batch} \longrightarrow \text{Export Idempotency Key} \longrightarrow \text{Provider Acknowledgment} \longrightarrow \text{GL Subledger}$$

### 2. Reconciliation State Machine
```
[ PREPARING ]
      |
      v
[ VALIDATING ] ---> (Mismatch Detected) ---> [ EXCEPTION_REVIEW ]
      |                                              |
      v (Clean Batch)                                | (Resolved)
[ HR_APPROVAL ] <------------------------------------+
      |
      v
[ PAYROLL_APPROVAL ]
      |
      v
[ EXPORT_PENDING ]
      |
      v
[ EXPORTED ]
      |
      +--------------> [ PROVIDER_REJECTED ] ---> [ RECONCILIATION_REQUIRED ]
      |
      v
[ PROVIDER_ACCEPTED ]
      |
      v
[ RECONCILED ] ---> [ CLOSED ]
```

### 3. Critical Financial Invariants
1. **$\text{APPROVED} \neq \text{EXPORTED} \neq \text{PROVIDER\_ACCEPTED} \neq \text{PAID}$**: Each transition represents an explicit legal and technical milestone. A batch cannot be marked paid without verified banking/clearinghouse confirmation.
2. **Export Idempotency:** Every provider export transmits a deterministic `idempotencyKey` based on tenant, legal entity, batch ID, and content hash. Duplicate export calls are rejected.
3. **Integer Minor-Unit Math:** All pay rates, additions, overtime premiums, and statutory deductions are calculated in integer minor currency units (paise/cents) to eliminate floating-point rounding discrepancies.
4. **Retroactive Adjustments:** Historical closed batches are never rewritten. Retroactive pay corrections create explicit delta adjustment lines in the current open payroll cycle.
