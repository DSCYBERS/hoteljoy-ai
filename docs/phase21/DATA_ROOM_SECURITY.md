# Phase 21: Global Hospitality Investment Intelligence — Confidential Data Room Security

### 1. Data Room Architecture
The **Confidential Deal Room** provides enterprise-grade isolation for highly sensitive M&A records:
- **NDA Gating**: External reviewers and advisors cannot view or download documents without an active, counter-signed Non-Disclosure Agreement.
- **Granular RBAC**: Access is scoped per deal. A reviewer authorized for Deal A has zero visibility into Deal B.
- **Watermarking & Tamper-Evidence**: PDF downloads incorporate dynamic session watermarks (viewer identity, IP, timestamp).
- **Download Restrictions & Expiration**: Privileged documents can be designated view-only; temporary guest grants expire automatically.
- **Malware Screening & Type Whitelisting**: Uploads are restricted to approved MIME types (`application/pdf`, `application/vnd.openxmlformats-officedocument.spreadsheetml.sheet`, `image/png`) and screened for malicious signatures.

### 2. Document Retention & Versioning
Every uploaded document is cryptographically hashed with SHA-256 and immutably versioned. Updated files create new revisions while preserving the historical audit trail.
