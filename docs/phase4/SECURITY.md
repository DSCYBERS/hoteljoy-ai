# Phase 4: Hotel Operations — Security Architecture & Threat Model

## 1. Multi-Tenant Property Isolation
- Every database query, state mutation, and SSE broadcast strictly filters by `property_id` and `organization_id`.
- Staff permissions are evaluated based on employee assignment; cross-property access is denied by default unless the user is a multi-property regional manager.

---

## 2. Guest Token Security & Privacy Protection
- **No Direct Room-Number Access**: Room numbers alone cannot authorize guest services.
- **HMAC / JWT Guest Sessions**: Guest portal access requires a cryptographically signed token generated during check-in or verified via confirmation code + guest phone/email.
- **Short-Lived Expiration**: Guest portal tokens expire automatically at standard checkout time (12:00 local time). Post-checkout requests require front-desk re-authentication.

---

## 3. Financial Posting Idempotency & PCI Guardrails
- **Zero Raw Card Storage**: No PANs, CVVs, or magnetic stripe tracks are ever written to the hotel database or application logs.
- **Idempotent Charge Keys**: Every POS and room-service transaction requires a unique client-generated or server-hashed `idempotency_key`. Duplicate requests within 24 hours return the cached receipt.
- **Audit Logging**: Every room charge, discount, void, refund, or rate override generates an immutable row in `audit_logs` capturing `user_id`, `actor_role`, `ip_address`, and payload diffs.

---

## 4. AI Operations Supervisor Boundaries
- AI tools run with read-only database connections for analytics, exception detection, and summary generation.
- Automated executions are strictly restricted to low-risk operational hints (e.g. task re-prioritization suggestions, draft replies).
- Reversals, financial voids, room moves, and check-in overrides **strictly require human employee sign-off**.
