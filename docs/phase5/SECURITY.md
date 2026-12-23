# Phase 5: Security Architecture & Threat Model

## 1. Threat Model & Mitigations (OWASP API Top 10)

| Threat Vector | Potential Impact | Architecture Mitigation |
|---|---|---|
| **Broken Object-Level Authorization (BOLA)** | Attendant at Hotel A viewing Hotel B guests or invoices. | Strict `organization_id` & `property_id` enforcement in all repository queries and domain services. |
| **Tenant Takeover** | Malicious tenant modifying foreign organization data. | Cryptographically verified Supabase auth context checked against organization membership tables. |
| **Coupon Stacking & Overflow** | Guest applying multiple coupons or exceeding usage limits. | Atomic coupon validation and usage increment within database transaction; coupon capacity reservation during quote. |
| **Loyalty Double-Spending** | Concurrent redemption draining balance into negative. | Row-level locking on `loyalty_members` (`WHERE points_balance >= :pts`) within serializable transactions. |
| **Custom Domain Hostname Takeover** | Attacker registering a tenant's pending domain. | CNAME and DNS TXT verification token challenge required before proxy routing activation. |
| **Stored XSS in Hotel Content** | Custom hotel website HTML injecting malicious scripts. | Markdown and HTML sanitization using DOMPurify / strict AST whitelisting. |
| **Marketing Consent Bypass** | Unsolicited marketing emails sent to OTA guests. | Automated suppression of OTA-origin guest emails from marketing broadcasts; opt-in receipts required. |
