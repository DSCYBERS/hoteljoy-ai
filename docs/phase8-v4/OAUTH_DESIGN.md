# Phase 8 V4 — Hardened OAuth 2.0 & Token Architecture
## RFC 9700 / RFC 10017 Standards, PKCE, Single-Use Rotation & Audience Binding

### 1. Cryptographic Invariants

```mermaid
sequenceDiagram
    autonumber
    actor HotelAdmin as Hotel Administrator
    participant Browser as Admin Browser
    participant AuthServer as OAuth Authorization Server
    participant PartnerApp as Partner Cloud Application
    participant Gateway as API Gateway

    PartnerApp->>Browser: Redirect with code_challenge (S256), client_id, scopes, state
    Browser->>AuthServer: Authenticate Hotel Admin & Present Consent Dialog
    HotelAdmin->>AuthServer: Approve Scopes for Specific Properties (e.g. Prop 101, 102)
    AuthServer->>Browser: Redirect to exact partner redirect_uri with code & state
    Browser->>PartnerApp: Deliver authorization code
    PartnerApp->>AuthServer: POST /oauth/token with code & code_verifier
    AuthServer->>AuthServer: Verify PKCE: SHA256(verifier) == challenge
    AuthServer->>PartnerApp: Issue short-lived access_token (900s) & single-use refresh_token
    PartnerApp->>Gateway: GET /api/v1/reservations with Bearer access_token
    Gateway->>Gateway: Check signature, expiry, audience, property scope & rate limit
    Gateway-->>PartnerApp: Return scoped reservation summary
```

### 2. OWASP API Security Mitigation

- **API1:2023 Broken Object Level Authorization (BOLA)**:
  - Tokens are strictly bound to authorized property IDs (`properties: ["prop_1"]`). Accessing `prop_2` returns `HTTP 403 Forbidden`.
- **API3:2023 Broken Object Property Level Authorization (BOPLA)**:
  - DTO projections strip unapproved fields (e.g. guest credit card PANs, passport numbers) even when reading reservation summaries.
- **Replay Protection**:
  - Refresh tokens belong to an immutable `familyId`. If an already-used refresh token is presented again, the entire family is revoked immediately.
