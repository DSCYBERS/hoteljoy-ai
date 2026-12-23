# Phase 12: Guest Folio, Payments & Express Checkout

### Canonical Folio Presentation
- The Guest Super App reads directly from the canonical PMS Unified Folio (Phase 1, 4, 11).
- It never computes an independent guest balance.
- Itemized charges display room nights, taxes (VAT/GST/Occupancy), POS dining charges, and verified deposit payments.

### Payment Tokenization & PCI DSS Compliance
- Raw credit card PANs and CVVs are NEVER captured, processed, or stored on hotel servers.
- Payments utilize tokenized provider interfaces (Stripe Elements / Checkout sessions / Apple Pay).
- Payment success is confirmed ONLY upon cryptographic webhook callback or server-to-server verification. A browser redirect alone never marks a payment as successful.

### Express Checkout Workflow
1. **Folio Balance Verification:** Outstanding balance must be exactly $0.00 (or settled via stored tokenized card).
2. **Pending Order Check:** Verify zero unbilled kitchen orders or unclosed bar tabs.
3. **Canonical PMS Checkout:** Call canonical `checkOutReservation` service to set status to `CHECKED_OUT`.
4. **Key Revocation:** Trigger immediate digital room key revocation across active lock adapters.
5. **Electronic Invoice / Receipt:** Dispatch final tax invoice and itemized folio receipt via email.
