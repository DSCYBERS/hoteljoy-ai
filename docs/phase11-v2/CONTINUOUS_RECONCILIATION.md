# Phase 11 V2: Continuous Reconciliation Engine

### System Purpose
The Continuous Reconciliation Engine eliminates traditional "month-end surprise" discrepancies by running continuous automated verification between operational subledgers and General Ledger control accounts.

### 8 Subledger-to-GL Control Account Pairs

1. **Guest Ledger AR vs Folio Balances:**
   - GL Account: `11200 Guest Ledger AR`
   - Subledger Source: PMS Active Guest In-House Folio Open Balances
   - Tolerance: 0 cents ($0.00).

2. **Guest Advance Deposits vs Advance Booking Liability:**
   - GL Account: `21100 Guest Deposit Liability`
   - Subledger Source: PMS Future Reservation Deposit Receipts unapplied
   - Tolerance: 0 cents ($0.00).

3. **POS Terminal Sales vs POS Clearing Account:**
   - GL Account: `11150 Card Clearing / POS Settlements`
   - Subledger Source: F&B POS and Spa Terminal Z-Reports
   - Tolerance: 0 cents ($0.00).

4. **OTA Net Receivables vs OTA Settlement Ledger:**
   - GL Account: `11300 OTA Clearing Receivable`
   - Subledger Source: Booking.com / Expedia Virtual Card & Payout Schedules
   - Tolerance: Within currency rounding ($0.05 / 5 cents).

5. **Accounts Payable vs Open Supplier Invoices:**
   - GL Account: `20100 Accounts Payable Control`
   - Subledger Source: Approved unpaid Vendor Invoices in AP subledger
   - Tolerance: 0 cents ($0.00).

6. **City Ledger Corporate AR vs B2B Master Billing Accounts:**
   - GL Account: `11250 City Ledger AR`
   - Subledger Source: Direct Bill / Corporate Client outstanding balances
   - Tolerance: 0 cents ($0.00).

7. **Bank Clearing vs Unsettled Merchant Gateway Transits:**
   - GL Account: `10200 Credit Card Clearing Account`
   - Subledger Source: Stripe / Merchant Processor unsettled transaction queue
   - Tolerance: 0 cents ($0.00).

8. **Tax Clearing vs Generated Tax Liability:**
   - GL Account: `21300 Occupancy Tax Payable` + `21310 Sales Tax Payable`
   - Subledger Source: Sum of tax breakdowns across PMS, POS, and Ancillary invoices
   - Tolerance: 0 cents ($0.00).

### Discrepancy Case Lifecycle
When a mismatch exceeds the configured tolerance, the engine creates a `ReconciliationCase`:
- `DETECTED`: Initial discovery with root-cause diagnostic (missing journal, duplicate batch, timing delay).
- `INVESTIGATING`: Assigned to property finance controller with audit notes.
- `PROPOSED_RESOLUTION`: Adjustment journal drafted or subledger sync proposed.
- `RESOLVED`: Adjustment executed and approved by finance director.
- `VERIFIED`: Re-run of automated reconciliation confirms 0 variance.
