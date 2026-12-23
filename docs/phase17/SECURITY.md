# Phase 17: Commercial Security, Data Isolation & Anti-Fraud
## Security Controls, Conflict Prevention & Threat Model

### 1. Multi-Tenant Sales Data Isolation
- **Account-Level Scoping:** Sales representatives have access only to accounts within their assigned territory or direct assignment.
- **Partner Isolation:** Commercial partners can only view opportunities they submitted and were approved for. They cannot view other partners' pipelines or platform-wide customer metrics.
- **Strict Wall from Guest Data:** Sales CRM users and commercial AI agents have zero access to production hotel guest folios, payment card credentials, or room access keys.

### 2. Commercial Threat Model & Countermeasures
1. **Quote & Discount Tampering:** Quotes are cryptographically hashed and versioned. Line item modifications invalidate previously granted discount approvals.
2. **Referral Poaching:** Timestamped proof of introduction and domain match prevent claiming credit for pre-existing accounts.
3. **Forged Contract Execution:** Callbacks must pass HMAC verification against known provider secrets. Execution hashes are immutably logged in the audit ledger.
4. **Prompt Injection in Lead Notes:** Public contact form submissions and lead notes are sanitized before ingestion into AI summarization tools to prevent system prompt extraction or unauthorized workflow triggers.
