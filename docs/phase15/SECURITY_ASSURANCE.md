# Multi-Tenant Security & OWASP ASVS Assurance
## AI Hotel OS Production Assurance & Governance

### 1. Multi-Tenant Zero-Trust Mandate
The AI Hotel OS hosts independent hotel owners, franchise operators, and global hotel management corporations on shared multi-tenant database infrastructure. A single cross-tenant data leak constitutes an immediate critical security failure.

---

### 2. OWASP ASVS 5.0.0 Alignment Matrix

| ASVS Section | Verification Requirement | Platform Implementation & Defense | Test Verification |
|---|---|---|---|
| **V1: Architecture** | Tenant data isolation at rest and in transit | Mandatory `tenant_id` on all relational tables, Postgres Row-Level Security (RLS) enforcement. | Automated adversarial query test checking multi-tenant partition breach attempts. |
| **V2: Authentication** | Secure credential storage, MFA, and session tokens | Argon2id password hashing, Supabase Auth integration, WebAuthn biometric passkeys for staff. | Brute-force rate limiting, expired session token rejection verification. |
| **V3: Session Mgmt** | Session timeout, revocation, and rotation | Cryptographically random session IDs, automatic 15-minute idle logout for front-desk terminals. | Concurrent session eviction and manual session revocation tests. |
| **V4: Access Control** | Object-level authorization (IDOR protection) | RBAC with least privilege; every API query validates `user.organization_id == resource.organization_id`. | Cross-tenant reservation ID fetching throws HTTP 404 / 403. |
| **V5: Cryptography** | Protection of secrets and guest PII | AES-256 encryption at rest; TLS 1.3 in transit; payment card details tokenized (PCI-DSS Scope 1 reduction). | Raw plaintext PAN scan on database dumps; zero PAN storage verified. |
| **V13: API Security** | Strict schema validation and rate limiting | Zod schema validation on all ingress endpoints, per-tenant token bucket rate limiters. | Fuzzing with malformed payloads, oversized headers, and SQL injection vectors. |

---

### 3. Tenant Boundary Verification Suite
The security assurance engine executes automated adversarial probes against all public and internal endpoints:
1. **Cross-Tenant IDOR Invariant**: A valid JWT from Tenant A attempting to read `GET /api/reservations/{tenant_b_id}` must receive `404 Not Found` (never exposing record existence).
2. **Cross-Tenant Mutation Invariant**: A staff user in Hotel X attempting to post a room charge to Hotel Y's folio must receive `403 Forbidden` and trigger an automated security alert.
3. **Secret Hygiene Scan**: Automated scanners verify that no unencrypted API keys, bearer tokens, or database passwords reside in git commits, logs, or error responses.
