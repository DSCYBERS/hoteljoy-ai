# Express Checkout 2.0 & Financial Reconciliation — Phase 12 V2

### 1. Checkout State & Invariant Lifecycle
Express checkout allows verified guests to settle their stay folio and depart without visiting the reception desk, subject to rigorous financial and operational gates:

```
[Guest Initiates Express Checkout]
                 |
                 v
     [Pre-Checkout Validation]
     - Room inspected or express inspection policy active?
     - Pending POS/KDS orders? (Must be COMPLETED or CANCELLED)
     - Key return / lock state verified?
                 |
                 v
       [Folio Balance Check]
                 |
                 +---> Balance = 0: Instant completion
                 |
                 +---> Balance > 0:
                       - Charge pre-authorized card on file via Payment Gateway
                       - On Success: Post payment transaction to General Ledger
                       - On Failure / Timeout: Reconcile uncertain payment, keep folio open
                 |
                 v
   [Canonical Checkout Completion]
   - PMS stay status -> CHECKED_OUT
   - Housekeeping dirty room ticket generated
   - Digital Key revoked immediately across all companion devices
   - Final VAT / GST compliant digital receipt issued
```

### 2. Uncertain Payment Recovery
In the event of a gateway network timeout during express checkout:
- System does **not** double-charge or immediately mark checkout complete.
- Places checkout in `PAYMENT_PENDING_VERIFICATION`.
- Queries payment provider idempotent inquiry API or waits for webhook callback before either finalizing checkout or paging the front desk agent.
