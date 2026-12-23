# Phase 5: Integration Marketplace & Partner APIs

## 1. Integration Platform Overview

The Integration Marketplace enables verified third-party partners (accounting software, CRM tools, keycard door locks, payment gateways, and approved OTA channels) to connect securely to hotel properties.

```mermaid
graph LR
    Partner[Partner Application e.g. Tally Prime / QuickBooks]
    Auth[OAuth / Scoped API Credentials]
    Gateway[API Gateway & Rate Limiter]
    Webhooks[Signed Outbox Webhook Dispatcher]
    Tenant[(Scoped Tenant DB)]

    Partner --> Auth
    Auth --> Gateway
    Gateway --> Tenant
    Tenant --> Webhooks
    Webhooks -->|HMAC-SHA256 Signed Payload| Partner
```

---

## 2. Security & Webhook Delivery Invariants

1. **Scoped Permissions**:
   - Partner tokens are strictly scoped (e.g. `read:reservations`, `read:folios`, `write:housekeeping_status`).
   - Integrations have zero raw database access.

2. **Signed Webhooks**:
   - Outbound webhook events include an `X-HotelOS-Signature` header computed using HMAC-SHA256 with the app's secret.
   - Events include unique `id`, `occurred_at`, and `schema_version`.

3. **No Sensitive PII in Webhooks**:
   - Passwords, raw credit card PANs, and unredacted identity documents are strictly excluded from webhook payloads.
