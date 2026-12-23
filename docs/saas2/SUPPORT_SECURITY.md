# AI Hotel OS — SaaS 2.0 Customer Support, Diagnostics & Access Boundaries

## 1. Safe Support Access Architecture

Platform engineers and implementation specialists cannot freely impersonate or browse customer organizations. Support access must strictly satisfy the following criteria:

- **Explicit Customer Authorization**: A verified `hotel_owner` must grant access via `/support`.
- **Purpose-Bound & Scoped**: Access is granted for a specific issue (e.g. "OTA parity disparity") and scoped strictly to the target organization.
- **Time-Limited**: Grants automatically expire after the requested duration (e.g. 4 hours).
- **Read-Only by Default**: Support staff receive `READ_ONLY_DIAGNOSTICS` permissions.
- **Secret Redaction**: Payout bank passwords, full card PANs, and raw OTA provider API keys are masked or hidden from support views.
- **Zero Universal Impersonation**: Platform Super Admins cannot bypass audit logs or view unredacted customer secrets.

---

## 2. Automated Support Diagnostic Workflows
The Support Triage Engine automatically generates diagnostics across 12 categories:
- **Billing**: Subscription status, invoice history, payment method expiry.
- **Account Access**: Locked users, session resets, MFA recovery.
- **Rooms & Rates**: Duplicate room numbers, tax slab mismatches.
- **OTA Channels**: ARI sync latency, mapping code discrepancies.
- **Payments & Settlements**: Flow B merchant KYC state, IFSC routing status.
- **Plugins**: Webhook failure counts, credential expiry warnings.
- **Domains**: DNS challenge state, SSL expiration warnings.
- **Security Incidents**: Cross-tenant anomalies, failed brute force attempts.
