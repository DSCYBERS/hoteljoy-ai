# FINANCIAL CLOSE & PERIOD CONTROL SPECIFICATION

### 1. Financial Period Lifecycle
Periods: `OPEN` &rarr; `CLOSE_IN_PROGRESS` &rarr; `SOFT_CLOSED` &rarr; `HARD_CLOSED` &rarr; `REOPEN_REQUESTED` &rarr; `REOPEN_APPROVED`
- **Soft Close**: Restricts operational postings; allows accounting adjusting entries.
- **Hard Close**: Blocks all postings unconditionally. Backdated postings are rejected with `PERIOD_LOCKED_ERROR`.
- **Reopen Authorization**: Requires dual Controller + General Manager sign-off with documented audit reason.

### 2. Period Close Pre-Flight Checklist
Prior to locking a period, the system verifies:
1. Room Revenue Reconciled (Night Audit charges == Ledger Room Revenue).
2. POS Revenue Reconciled (Total closed tickets == Ledger F&B Revenue).
3. Guest Deposit Liability Balanced (Folio unapplied balances == Liability account).
4. Bank & Processor Clearing Accounts Cleared / Reconciled.
5. AP & AR Subledgers Matched to GL control accounts.
6. Depreciation Run Completed for all active fixed assets.
7. Trial Balance strictly in equilibrium ($\sum \text{Debits} = \sum \text{Credits}$).
