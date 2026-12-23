# Phase 16: Customer Data Portability & Governed Offboarding

## Offboarding Protocol & Data Sovereignty
In compliance with GDPR Article 20 and SOC 2 Type II controls, departing hotel customers retain complete ownership of their operational and financial data.

## Structured Export Archive
Upon authorized customer request, the platform packages a cryptographically signed tarball containing:
1. **Guest Profile & History Archive**: JSON/CSV records with hashed payment identifiers.
2. **Financial Ledger & Invoice History**: Compliant accounting exports and tax audit files.
3. **Operational Logs & Incident Audits**: Historical housekeeping, maintenance, and shift logs.
4. **Property Configuration Manifest**: Room topologies, rate plan hierarchies, and inventory metadata.

## De-provisioning Steps
1. **Integration Credential Revocation**: Active OTA tokens, payment webhooks, and lock bridge secrets are immediately rotated and deleted.
2. **Tenant Access Freeze**: Staff logins are deactivated; customer admin retains 30-day read-only archive download privilege.
3. **Secure Purge**: After statutory retention (90 days), data partitions are purged using DoD 5220.22-M cryptographic erasure.
