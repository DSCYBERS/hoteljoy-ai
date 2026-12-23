# Phase 8 V4 — Ecosystem Threat Model & Mitigation Matrix
## Threat Vectors, Attack Surfaces & Defense Controls

| Threat Vector | STRIDE Category | Target Component | Defense & Mitigation Control |
|---|---|---|---|
| **Malicious Developer App** | Elevation of Privilege | App Marketplace | Automated security scan, mandatory review, immutable versions. |
| **Excessive Scope Claim** | Information Disclosure | OAuth Auth Server | Strict default-deny, hotel admin consent per property set. |
| **OAuth Authorization Code Interception** | Spoofing | OAuth Auth Server | PKCE (S256) mandatory, exact registered redirect URI match. |
| **Refresh Token Theft** | Elevation of Privilege | Token Store | Single-use rotation, token family tracking, replay revocation. |
| **SSRF via Webhook URL** | Tampering / Information Disclosure | Webhook Dispatcher | OWASP SSRF firewall, private/loopback/metadata IP drop. |
| **DNS Rebinding** | Tampering | Egress Gateway | Synchronous pre-flight DNS resolution before HTTP socket open. |
| **Split-Brain Reservations** | Consistency / Integrity | Regional Data Plane | Single authoritative writer per property, leader fencing epochs. |
| **Physical Door Lock Impersonation** | Physical Security | Hardware Hub | Fourfold verification: active stay, room match, guest identity, valid dates. |
| **AI Prompt Injection** | Tampering | AI Agent Gateway | Sanitization regex firewall, bounded tool permissions. |
| **Unauthorized Financial Action** | Financial Integrity | AI Agent Gateway | Mandatory human approval required for rates, refunds, cancels. |
