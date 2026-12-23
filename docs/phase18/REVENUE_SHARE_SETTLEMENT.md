# Phase 18: Revenue Share & Developer Settlement Subledger
## 80/20 Platform Split, Collection Gating & Payout Verification

### 1. Revenue Share Policy
The standard commercial agreement grants:
- **80% Net Developer Payout:** Credited to the verified developer organization's settlement subledger.
- **20% Platform Fee:** Retained by AI Hotel OS for platform hosting, security reviews, and API gateway infrastructure.

Custom negotiated splits (e.g. 85/15 for Strategic Tier-1 Partners) must be backed by an approved Commercial Partner Agreement.

### 2. Settlement Lifecycle & Financial Safety
```mermaid
stateDiagram-v2
    [*] --> ACCRUED_PENDING_COLLECTION
    ACCRUED_PENDING_COLLECTION --> ELIGIBLE_FOR_SETTLEMENT: Cash Collected Verified
    ELIGIBLE_FOR_SETTLEMENT --> DISBURSEMENT_QUEUED: Finance Sign-off
    DISBURSEMENT_QUEUED --> PAID_VERIFIED: Bank / Stripe Transfer Confirmed
    ACCRUED_PENDING_COLLECTION --> CHARGEBACK_ADJUSTED: Customer Refund / Dispute
```

### 3. Absolute Financial Safeguards
- **No Automatic Payouts on Invoicing:** A developer payable cannot be disbursed merely because an invoice was issued. Funds must be authoritatively collected and settled in the platform account.
- **Refund & Chargeback Clawbacks:** In the event of a customer refund or merchant chargeback, the developer's settlement ledger is automatically debited for the proportional revenue share.
- **Dual-Key Disbursement Authorization:** Payout batches require independent Finance Director approval before transmission to banking or payout rails.
