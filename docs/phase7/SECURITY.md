# AI HOTEL OS — PHASE 7: SECURITY, PRIVACY & COMPLIANCE

**Document Version**: 1.0.0  
**Authors**: Application Security Engineer, Data Privacy Officer  

---

## 1. Threat Modeling for Hotel Launch & Migration

The onboarding and migration of real hotel properties introduces high-risk threat vectors that must be actively mitigated:

| Threat Vector | Potential Impact | Phase 7 Architectural Mitigation |
|---|---|---|
| **Cross-Tenant Migration Leak** | Hotel A importing or seeing Hotel B's reservations. | Enforce strict `organizationId` and `propertyId` scoping in all migration staging queries and canonical write transactions. |
| **Malicious Migration File Upload** | Remote code execution or server compromise via corrupted CSV/XLSX/XML. | In-memory stream parsing, file size limits (max 50MB), MIME-type verification, and sanitization of formula injection (`=cmd|...`). |
| **Forged Cutover Approval** | Rogue user prematurely activating live system without GM sign-off. | Cryptographically signed digital approval tokens requiring Multi-Factor Authentication (MFA) or dual-custody verification. |
| **Unauthorized Support Access** | Support engineers inspecting confidential guest folios without cause. | Time-limited support access tokens (max 4-hour window) with mandatory reason logging and 100% audit trail coverage. |
| **Financial Duplication on Import** | Re-billing historical folio charges or double-crediting advance deposits. | Historical stays imported with immutable provenance flags (`isHistoricalMigrationRecord = true`) and zero debit triggers. |
| **DPDP 2025 / GDPR Violations** | Scraping or importing guest personal data without explicit legal consent. | Mandatory consent classification (`CHECKOUT_OPTIN`, `LEGACY_PMS_CONSENT_AUDITED`) and automated PII scrubbing. |

---

## 2. DPDP Act 2025 & GDPR Compliance Checklist

For commercial hotel operations:
1. **Notice & Purpose Specification**: All direct booking guest touchpoints provide granular consent notices.
2. **Right to Erasure & Correction**: Guest CRM provides a verified workflow for data deletion, preserving only mandatory statutory tax records (GST/invoice archiving).
3. **Data Localization**: Hotel financial records and identity vaults remain stored in compliant, self-hostable sovereign database nodes.
4. **Third-Party AI Isolation**: Raw guest personal records (names, passports, credit card tokens) are never dispatched to public external LLMs.
