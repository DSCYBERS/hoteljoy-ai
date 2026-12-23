# ACCOUNTS PAYABLE & VENDOR MANAGEMENT SPECIFICATION

### 1. Accounts Payable Lifecycle
- **Vendor Onboarding**: Captures legal company name, tax ID (GSTIN/EIN), payment terms (e.g. Net 30), and verified bank details.
- **Bank Detail Change Verification**: Any modification to vendor banking coordinates requires independent verification and approval by a Finance Controller before payments can be scheduled.
- **Invoice Capture & Duplicate Detection**:
  - Checks vendor ID, invoice number, and invoice amount.
  - Rejects duplicate vendor invoices with `DUPLICATE_SUPPLIER_INVOICE_REJECTED`.
- **Payment Scheduling & Aging**:
  - Tracks aging buckets: Current, 1–30 days, 31–60 days, 61–90 days, 90+ days.
  - Generates payment proposals for CFO / Controller approval.
  - Two-person rule: AP clerk entering invoice cannot release payment.
