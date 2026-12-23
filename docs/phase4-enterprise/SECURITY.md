# Phase 4 Enterprise: Security, Privacy & Regulatory Compliance

## 1. Threat Modeling & Protections

| Threat Category | Potential Risk | Enterprise Countermeasure |
|---|---|---|
| **Cross-Property Access** | Staff at Hotel A viewing Hotel B guest records | Strict tenant/property scoping in RLS policies and application middleware. |
| **Guest Impersonation** | Malicious actor ordering room service to random room | HMAC tokenized guest session bound to active reservation and verified during check-in. |
| **Cashier Fraud** | Cashier pocketing cash and voiding bill | Blind drop shift settlement + manager credential required for all voids. |
| **Night Audit Tampering** | Manipulating revenue records post-close | Immutable financial postings; business date roll-forward locked. |
| **Guest PII Leakage** | ID documents or passport numbers exposed | AES-256 encrypted storage, role-masked display, automatic purge policy. |

---

## 2. Regulatory Compliance
- **India DPDP Act (Digital Personal Data Protection)**: Guest data minimization, explicit consent for marketing, prompt deletion post-stay upon guest request.
- **FSSAI Compliance**: Recording of Food Safety and Standards Authority of India licensing on all restaurant outlets and menus with expiration alerts.
- **PCI DSS Guardrails**: Zero storage of sensitive authentication data (card PAN, CVV, PIN). Direct integration with PCI-certified payment gateways.
