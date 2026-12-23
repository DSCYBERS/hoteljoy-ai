# Phase 8 — OAuth 2.0 Security Architecture
## RFC 9700 Best Practices, PKCE, Token Invariants & Audience Isolation

### 1. OAuth 2.0 Authorization Server Specifications

Our platform implements an authorization server strictly complying with:
- **RFC 6749**: OAuth 2.0 Authorization Framework.
- **RFC 7636**: Proof Key for Code Exchange by OAuth Public Clients (PKCE).
- **RFC 9700**: Best Current Practice for OAuth 2.0 Security.
- **RFC 10017**: Browser-Based Apps OAuth Security Profile.

### 2. Mandatory Protocol Invariants

1. **Authorization Code Grant with PKCE**:
   - `response_type=code` mandatory. Implicit grant (`response_type=token`) is prohibited.
   - `code_challenge` and `code_challenge_method=S256` required for all public clients and recommended for confidential clients.
2. **Exact Redirect URI Matching**:
   - Redirect URIs must match registered developer URIs character-for-character. Wildcards (`*`), open redirects, and non-HTTPS URIs (except `http://localhost` in local development) are rejected.
3. **Short-Lived Access Tokens**:
   - Access tokens have a maximum TTL of 900 seconds (15 minutes).
   - Cryptographically signed (HMAC-SHA256 or asymmetric Ed25519/RS256) containing `iss`, `sub`, `aud` (specific property/tenant), `exp`, and `scopes`.
4. **Refresh Token Rotation & Single-Use Enforcement**:
   - Refresh tokens are single-use. When exchanged, a new refresh token is issued and the previous one is invalidated.
   - If an invalidated refresh token is reused, the entire token family is immediately revoked (replay protection).
5. **Audience & Tenant Scoping**:
   - Tokens issued for Organization A cannot access resources in Organization B.
   - Tokens scoped to Property P1 cannot query data from Property P2.

### 3. Fine-Grained Permission Scopes

| Scope | Category | Sensitivity | Description |
|---|---|---|---|
| `property:read` | Metadata | Low | Read hotel address, room inventory definitions, timezone |
| `room:availability:read` | Inventory | Medium | Read real-time public room availability counts |
| `reservation:summary:read` | Booking | Medium | Read check-in dates, room types, non-PII booking counts |
| `reservation:create` | Booking | High | Create new reservation on behalf of hotel |
| `revenue:summary:read` | Financial | Medium | Read daily ADR, RevPAR, and occupancy curves |
| `guest:basic:read` | Guest | High | Read guest name and email (requires explicit justification) |
| `folio:summary:read` | Financial | High | Read room bill balance without full credit card data |
| `pos:catalog:read` | F&B | Low | Read restaurant menus and pricing |
| `housekeeping:tasks:read` | Operations | Low | Read room dirty/clean status and maintenance tickets |
| `webhook:manage` | Infrastructure | Medium | Register, update, and test webhook endpoints |
