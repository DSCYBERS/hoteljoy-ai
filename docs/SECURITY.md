# AI Hotel OS — Security Architecture & Hardening Guide

## 1. Threat Modeling & Core Defense-in-Depth

| Threat Vector | Potential Impact | Architecture Defense |
|---|---|---|
| **Cross-Tenant Data Leakage** | Hotel A accesses Hotel B's guests, revenue, or room availability. | Mandatory tenant ID injection in all queries, database RLS, and service-layer tenancy assertions. |
| **Concurrent Overbooking Race** | Two guests book the last room simultaneously. | Database-level row locking (`SELECT FOR UPDATE`), serializable transaction boundaries, and canonical availability counters. |
| **Credential & API Key Compromise** | Exposure of OTA credentials or payment tokens. | Sensitive credentials stored encrypted using `AES-256-GCM` with key rotation support; never logged or exposed in client payloads. |
| **Unauthorized Privilege Escalation** | Receptionist grants themselves General Manager or Admin permissions. | Backend RBAC validation checking JWT claims against current database role memberships on every mutation. |
| **Financial Document Tampering** | Changing historical charges or invoice totals post-settlement. | Invoices are permanently sealed upon generation; modifications require explicitly tracked reversal/adjustment line items. |
| **Brute Force & DoS Attacks** | Password guessing on staff login or booking spam on public engine. | Rate limiting per IP and per account, Argon2id adaptive work factors, and request payload size limits. |

---

## 2. Authentication & Session Management

- **Password Hashing**: Passwords hashed using **Argon2id** (memory cost: 64MB, iterations: 3, parallelism: 4) or managed through Supabase Auth scrypt/bcrypt.
- **Session Tokens**: Short-lived JWTs (15-60 minute expiry) with cryptographically verified signatures (JWKS / HS256).
- **Session Invalidation**: Global session revocation on password reset or account suspension via an incrementing `token_version` on the user record.
- **Password Policies**: Minimum 10 characters with uppercase, lowercase, numbers, and symbols. No common dictionary passwords.

---

## 3. Multi-Tenant Authorization & RBAC

Every inbound backend operation executes inside a verified security context:

```typescript
export interface SecurityContext {
  userId: string;
  globalRole: 'SUPER_ADMIN' | 'USER';
  activePropertyId?: string;
  propertyRole?: 
    | 'ORGANIZATION_OWNER'
    | 'GENERAL_MANAGER'
    | 'FRONT_DESK'
    | 'RESERVATIONS_MANAGER'
    | 'REVENUE_MANAGER'
    | 'HOUSEKEEPING_SUPERVISOR'
    | 'HOUSEKEEPING_STAFF'
    | 'ACCOUNTANT'
    | 'GUEST';
}
```

### Authorization Enforcement Rules:
1. `SUPER_ADMIN` can access platform endpoints (`/api/v1/admin/*`), but tenant operations default to explicitly selected property contexts.
2. Property staff tokens only permit access to endpoints matching `X-Property-Id` where their membership is verified active in `user_roles` or `memberships`.
3. If an authenticated user queries `/api/v1/properties/1111/reservations` while possessing permissions only for Property `2222`, the request is immediately rejected with `403 Forbidden`.
4. RLS policies on PostgreSQL act as a secondary barrier preventing SQL-level data crossover even if application-level filters fail.

---

## 4. Cryptographic Key Management

- **OTA & Gateway Secrets**: External API keys (e.g. Channel Manager, Stripe, Razorpay) are stored in `channel_connections.encrypted_credentials` and `payment_gateway_credentials.encrypted_credentials`.
- **Encryption Algorithm**: `AES-256-GCM` with random 96-bit IV per encryption and authentication tags.
- **Master Encryption Key**: Injected via `OTA_CREDENTIAL_KEY` in `.env`; never hardcoded in source control.

---

## 5. Input Validation & API Protection

- **Schema Validation**: All request bodies and query parameters pass through strict Zod / DTO validators with `stripUnknown: true` to prevent mass assignment vulnerabilities.
- **SQL Injection Prevention**: All queries use parameterized statements through Prisma ORM or prepared SQL statements. Direct string concatenation in queries is strictly disallowed.
- **CORS Configuration**: Restrict allowed origins to verified tenant domains and direct booking hostnames; credentials disallowed on wildcard origins.
- **Security Headers**:
  - `Content-Security-Policy: default-src 'self' ...`
  - `X-Frame-Options: DENY`
  - `X-Content-Type-Options: nosniff`
  - `Strict-Transport-Security: max-age=31536000; includeSubDomains`
  - `Referrer-Policy: strict-origin-when-cross-origin`

---

## 6. Audit Logging & Compliance

All critical business events emit an immutable record into `audit_logs`:
- Rate plan and room price alterations
- Reservation cancellations and refund issuances
- Room moves and check-in / check-out actions
- User role changes and staff invitations
- Configuration changes to hotel tax rates and policies

Logs capture `user_id`, `property_id`, `action`, `before_state`, `after_state`, and `ip_address`. Sensitive fields (passwords, card CVVs, raw tokens) are automatically redacted prior to persistence.

---

## 7. Production Hardening Checklist

- [ ] All default passwords and test accounts disabled.
- [ ] Strong random strings for `OTA_CREDENTIAL_KEY`, `JWT_SECRET`, and database passwords.
- [ ] Database accessible only via internal private network (Docker internal network or VPC).
- [ ] TLS 1.3 enforced on reverse proxy.
- [ ] Automated daily database backups with encryption at rest.
- [ ] Structured logging configured without PII or access tokens.
- [ ] Rate limits tuned for public booking endpoints (max 30 requests/minute per IP).
