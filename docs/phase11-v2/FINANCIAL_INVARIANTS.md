# Phase 11 V2: Financial Invariants & Core Guarantees

### Invariant 1: Exact Minor-Unit Decimal Arithmetic
- All monetary amounts across the system (GL entries, forecasts, reconciliations, valuations, debt service) MUST be stored and computed as integer minor units (e.g. cents for USD/EUR, pence for GBP, yen for JPY).
- Zero floating-point arithmetic allowed for ledger balances, cash positions, or financial reconciliations.
- Ratios and percentages (e.g., DSCR, IRR, capitalization rates) are computed using high-precision rational representations or deterministic scaled integers (e.g., basis points 1 bp = 0.0001).

### Invariant 2: Subledger-to-GL Parity & Zero Unexplained Balances
- The balance of any subledger control account in the General Ledger (e.g., 11200 Guest Ledger AR, 21100 Guest Deposit Liability, 20100 Accounts Payable) MUST equal the sum of outstanding active balances in its corresponding subledger at all times.
- Any deviation creates a high-priority `ReconciliationCase` with status `DETECTED` and locks automated period closing for that control domain until investigated and resolved.

### Invariant 3: Zero Autonomous AI Financial Posting
- Artificial Intelligence models, autonomous agents, and background heuristic engines are strictly advisory.
- Under NO circumstance may an AI agent or automated background process post a journal entry, initiate a fund transfer, release an AP payment, or unlock a closed accounting period.
- Any attempt by AI to mutate financial state must be intercepted by the kernel security boundary and aborted with `SECURITY_ALERT_AI_FINANCIAL_MUTATION_PROHIBITED`.

### Invariant 4: Commitment Separation from Balance Sheet Liability
- Future contractual commitments (e.g., long-term elevator maintenance, multi-year property management contracts, SaaS subscriptions) are tracked in the `ContractCommitment` register.
- Commitments MUST NOT be booked as accounting liabilities or expenses until the underlying goods or services are delivered, invoiced, or accrued in compliance with GAAP/IFRS.
- Commitments feed the 13-Week Cash Flow Forecast and Capex studio directly as future cash outflows.

### Invariant 5: Irrevocable Audit Evidence & Hash Integrity
- All reconciliation sheets, period close certificates, owner financial statements, and valuation models must be registered in the `AuditEvidenceVault`.
- Each evidence object is sealed with a SHA-256 content digest. Once sealed, evidence records cannot be deleted or mutated; changes require an append-only revision record.

### Invariant 6: Strict PII Redaction in Investor & Owner Packages
- Owner and institutional investor reporting packages generated through the `/owner/finance` endpoint MUST be sanitised to exclude all Guest Personally Identifiable Information (Guest names, credit card tokens, room assignments, phone numbers, email addresses).
- Reports present only aggregated departmental revenue, operational statistics (ADR, RevPAR, GOPPAR), cost lines, and anonymized corporate account aging.
