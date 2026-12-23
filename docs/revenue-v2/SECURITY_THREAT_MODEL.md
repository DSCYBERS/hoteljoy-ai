# Revenue Command Center V2 — Security Architecture & Threat Model

## 1. Threat Modeling Framework (STRIDE)

| Threat Category | Potential Attack Vector | Countermeasure in Revenue V2 |
|---|---|---|
| **Spoofing** | Forged user identity in rate approval API | JWT session verification + Argon2id / Supabase auth checks on every server function. |
| **Tampering** | Modifying proposed rates directly in transit or DB | Hash verification of proposal lines; strict Prisma schema constraints; optimistic locking. |
| **Repudiation** | User claiming they did not approve an erroneous rate | Immutable audit trail logging `actorId`, `ipAddress`, `timestamp`, `oldRate`, and `newRate`. |
| **Information Disclosure** | Competitor rate scraping or cross-tenant data leak | Strict multi-tenant row-level access control and property ownership filtering. |
| **Denial of Service** | Flooding simulator with heavy matrix computations | Rate limiting per property; computational limits on date range (max 90 days). |
| **Elevation of Privilege** | Analyst approving high-risk pricing proposal | Strict role-hierarchy check (Rank $\ge 60$ for approvals, rank $\ge 80$ for high risk). Self-approval blocked. |

---

## 2. AI Copilot Prompt-Injection Defense
The AI Revenue Copilot V2 uses strict guardrails:
1. **Read-Only / Draft-Only Tooling**: The Copilot cannot execute rate changes or approve proposals. It can only call read-only analytics tools and invoke `draftProposal`.
2. **Input Sanitization**: User inputs are stripped of system prompt overrides, delimiter manipulation (e.g., `SYSTEM:`, `### Instructions`), and raw SQL/JSON injection tokens.
3. **Property Scoping Boundary**: The Copilot context is strictly bound to the active `propertyId` validated by the user session. It cannot query or recommend rates for unauthenticated properties.

---

## 3. Data Protection & Audit Trails
- All financial metrics and rate proposals are tagged with `organizationId` and `propertyId`.
- No sensitive PII (guest credit card numbers, guest email addresses) is broadcast over revenue SSE streams or stored in revenue audit records.
