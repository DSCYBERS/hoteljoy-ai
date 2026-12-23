# TREASURY, CASH MANAGEMENT & BANK RECONCILIATION SPECIFICATION

### 1. Bank Reconciliation Engine
- **Authorized Statement Ingestion**: Parses standard bank statement CSV / MT940 / CAMT.053 exports.
- **Matching Rules**:
  - Matches bank transaction against General Ledger `PAYMENT_PROCESSOR_CLEARING` or `CASH_AND_BANK` entries.
  - Matches on Transaction Date, Reference Number / Batch ID, and Exact Currency Amount.
  - Statuses: `UNMATCHED`, `MATCHED`, `DISPUTED`, `RECONCILED`.
- **Payment Processor Clearing**:
  - Reconciles gross sales against net deposits after processor fees:
    $$\text{Gross Sales} - \text{MDR Fee} - \text{Chargebacks} = \text{Net Bank Deposit}$$
- **Cashier Shifts & Cash Counts**:
  - Tracks physical cashier drops and flags cash variances.
