# Financial Integrity, Ledger Balancing & Payment Assurance
## AI Hotel OS Production Assurance & Governance

### 1. Financial Correctness Mandate
In hospitality finance (Phases 11 & 11 V2), rounding errors, currency drift, unbalanced journal entries, or duplicate payment callbacks result in audit failures, regulatory penalties, and owner distrust. All financial data within AI Hotel OS is treated with banking-grade transactional rigor.

---

### 2. Core Financial Invariants & Safeguards

#### 1. Minor Units Currency Representation
- All monetary amounts across the system are stored strictly as 64-bit integers representing currency minor units (e.g., USD cents, EUR cents, INR paise).
- Floating-point representations (`FLOAT`, `REAL`, `DOUBLE`) are prohibited in financial tables and calculation pipelines.

#### 2. Strict Double-Entry Balancing Trigger
Every general ledger transaction must satisfy the fundamental accounting equation:
$$\sum \text{Debits} \equiv \sum \text{Credits}$$
- At the database level, deferred transaction triggers verify zero-sum balance before committing any journal transaction.
- Multi-currency transactions must balance both in local transaction currency and in the property's functional reporting currency, with explicit foreign exchange gain/loss line allocations.

#### 3. Folio Room Posting Invariants
- Room postings from POS outlets, spa systems, or minibar devices require active `CHECKED_IN` reservation status and valid credit authorization.
- Checked-out folios are permanently locked against automatic charges. Any late charge requires supervisor authorization and generates an explicit post-stay supplementary invoice.

---

### 3. Payment Gateway Webhook & Settlement Replay Protection

```
[Inbound Webhook] ──► [Verify Signature (HMAC SHA-256)]
                             │
                             ▼
                    [Check Idempotency Table]
                             │
            ┌────────────────┴────────────────┐
     (Already Exists)                 (New Transaction)
            │                                 │
            ▼                                 ▼
   [Return HTTP 200 Cached]          [Lock Folio Transaction]
                                              │
                                              ▼
                                     [Execute Payment Capture]
                                              │
                                              ▼
                                    [Generate GL Journal]
                                              │
                                              ▼
                                    [Store Idempotency Key]
                                              │
                                              ▼
                                    [Release Folio Lock]
```

#### Callback Assurance Rules:
1. **Network Retries**: Gateways (Stripe, Adyen) resend webhooks up to 72 hours if timeouts occur. The platform must handle identical event IDs idempotently without double-crediting guest folios.
2. **Payment Callback Race Conditions**: If a guest completes card checkout in the browser and the browser redirect arrives concurrently with the asynchronous server webhook, optimistic locking serializes the capture and ignores the secondary arrival.
3. **Settlement Statement Auto-Reconciliation**: Bank settlement CSV/CAMT.053 feeds are ingested, verified against internal payment intent hashes, and unreconciled variances (> $0.00) are flagged in the CFO Settlement Clearance workspace.
