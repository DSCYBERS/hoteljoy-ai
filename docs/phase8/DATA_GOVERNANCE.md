# Phase 8 — Data Residency & Regional Governance
## GDPR Compliance, Cross-Border Transfers, Privacy Policies & Tenant Boundaries

### 1. Data Residency Compliance

- Properties situated in the European Union (EU/EEA) store guest personal data and credit histories in `eu-central-1` (Frankfurt) or equivalent EU sovereign regions.
- For international hotel groups operating cross-border:
  - Cross-region data transfers require explicit legal transfer grounds (such as EU Standard Contractual Clauses or bilateral treaty safeguards).
  - Cross-border data export requests must be logged into the append-only audit stream with timestamp, actor, transfer justification, and destination country.

### 2. PII Minimization in Integrations

- Webhook payloads delivered to external apps omit sensitive guest data (passport numbers, full dates of birth, PANs) unless the application holds approved elevated scopes.
- Developer API responses return tokenized identifiers (`guestRefId`) rather than plaintext identity records wherever feasible.
