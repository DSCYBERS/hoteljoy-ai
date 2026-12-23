# Payroll Preparation Engine & Finance Reconciliation — Phase 13

### 1. Batch Lifecycle & Non-Negotiable Invariants
```
[DRAFT]
   |
   v
[COLLECTING_INPUTS]
   |
   v
[VALIDATING]
   |
   +---> Exceptions Detected ---> [EXCEPTIONS_FOUND] (Missing punches, unapproved overtime)
   |
   v
[PENDING_HR_APPROVAL]
   |
   v
[PENDING_PAYROLL_APPROVAL]
   |
   v
[APPROVED]
   |
   v
[EXPORTED]
   |
   +---> [PROVIDER_ACCEPTED] / [PROVIDER_REJECTED]
   |
   v
[RECONCILED] (Mapped to General Ledger in Phase 11 Finance ERP)
   |
   v
[ARCHIVED]
```

### 2. Legal & Financial Safety Rules
1. `APPROVED != PAID`: Approval indicates verified work inputs, not financial transfer.
2. `EXPORTED != PAID`: Export confirms batch transmission to clearinghouse.
3. No automatic bank transfers: The system prepares payroll inputs; cash disbursements are executed by licensed banking rails or designated payroll clearinghouses.
4. Duplicate export prevention: Idempotency keys prevent double payroll runs for identical pay periods.
