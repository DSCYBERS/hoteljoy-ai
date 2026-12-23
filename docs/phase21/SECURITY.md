# Phase 21: Global Hospitality Investment Intelligence — Security Threat Model

### 1. Threat Taxonomy & Mitigations

| Threat ID | Threat Vector | Impact | Deterministic Defense |
| :--- | :--- | :--- | :--- |
| **THREAT-01** | Unauthorized Deal Access | Competitor views confidential M&A deal room | Deal-specific RBAC and verified NDA status required |
| **THREAT-02** | Falsified Valuation Comps | Inflated appraisal leads to overpayment | Comparable data must link to verified arm's-length deed records |
| **THREAT-03** | Malicious Document Upload | Malware payload uploaded as seller P&L | File type whitelisting and virus scanning before storage |
| **THREAT-04** | Prompt Injection via Teaser | Hidden prompt injection in broker PDF overrides council | Ingestion scrubber sanitizes OCR text streams before LLM processing |
| **THREAT-05** | Undisclosed Assumption Drift | Cash flow formula edited after committee approval | SHA-256 snapshot binding flags `MODEL_DRIFTED` and halts process |
| **THREAT-06** | Restricted Cash Misallocation | Escrow or guest deposits allocated to equity | Financial ERP cash availability excludes restricted reserves |
| **THREAT-07** | AI Self-Approval Attempt | Compromised agent attempts to approve acquisition | Approval engine verifies human identity token and signing keys |
| **THREAT-08** | Unauthorized Wire Disbursement | Malicious user attempts to trigger fund transfer | Phase 21 lacks money transfer tools; cash requires Phase 11 multi-sig |
| **THREAT-09** | Premature OTA Publication | Newly acquired property published to OTA channels | Property remains locked until Phase 16 onboarding & Phase 15 release gates |
| **THREAT-10** | Cross-Tenant Deal Leaks | Deal data exposed across distinct portfolio owners | Tenant isolation and cryptographic deal perimeter enforcement |
