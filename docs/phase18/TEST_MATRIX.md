# Phase 18: Test Matrix & Acceptance Criteria
## 100 Mandatory Ecosystem Scenarios

The Phase 18 test suite (`tests/phase18-marketplace-ecosystem.test.ts`) verifies 100 critical scenarios:

### Section A: Publisher Identity (001–010)
- 001: Create verified developer organization.
- 002: Duplicate developer registration blocked.
- 003: Unauthorized publisher management blocked.
- 004: Publisher account takeover protection & MFA requirement.
- 005: Publisher suspension cascades to unpublishing apps.
- 006: Role removal and revocation within publisher org.
- 007: Missing commercial agreement rejection.
- 008: Unverified publisher cannot submit to public catalog.
- 009: Cross-publisher app access strictly denied.
- 010: Developer offboarding and credential invalidation.

### Section B: App Manifests (011–020)
- 011: Valid manifest accepted with semantic version.
- 012: Missing required manifest field rejected.
- 013: Insecure or wildcard redirect URI rejected.
- 014: Unsupported app type rejected.
- 015: Unsupported or invalid API scope rejected.
- 016: Incompatible platform product version rejected.
- 017: Invalid event subscription rejected.
- 018: Malicious configuration field sanitized and rejected.
- 019: Published version immutability enforced.
- 020: Scope expansion triggers renewed review requirement.

### Section C: OAuth & Permissions (021–030)
- 021: Authorization code flow with PKCE validation.
- 022: Incorrect OAuth state parameter rejected.
- 023: Invalid issuer or audience rejected.
- 024: Expired access token rejected.
- 025: Revoked token immediately denied.
- 026: Strict tenant scope isolation (Tenant A cannot access Tenant B).
- 027: Property scope isolation (Property 1 cannot access Property 2).
- 028: Resource object authorization (BOLA defense).
- 029: Privileged action denied to standard marketplace apps.
- 030: Permission escalation attempt blocked.

### Section D: App Installation (031–040)
- 031: Compatible application installation.
- 032: Duplicate installation request handled idempotently.
- 033: Unauthorized hotel user rejected from installing.
- 034: Missing administrator consent blocks installation.
- 035: Installation step timeout recovery and compensation.
- 036: OAuth grant callback uncertainty handled safely.
- 037: Configuration failure handled with clean rollback.
- 038: Successful connection verification check.
- 039: Installation state reconciliation.
- 040: Installation approval expiration after timeout.

### Section E: Extension Runtime (041–050)
- 041: Third-party origin isolation via sandboxed iframes.
- 042: Unsafe embedded script execution denied.
- 043: Strict CSP header enforcement.
- 044: Invalid postMessage origin rejected.
- 045: Invalid message schema rejected.
- 046: Sensitive host token not exposed across bridge.
- 047: App cannot navigate host window or privileged routes.
- 048: Session expiry unmounts extension surface.
- 049: App UI disabled immediately upon version suspension.
- 050: Extension provider outage does not disrupt hotel PMS.

### Section F: Webhooks & Events (051–060)
- 061: Authorized event subscription setup.
- 052: Unauthorized event type subscription rejected.
- 053: Webhook HMAC-SHA256 signature verification.
- 054: Duplicate event delivery handled idempotently.
- 055: Out-of-order event delivery handling.
- 056: Endpoint failure triggers exponential backoff retry.
- 057: Outbound webhook rate-limit enforcement.
- 058: Event payload data minimization (PII excluded).
- 059: Replay authorization verification.
- 060: Dead-letter queue recovery after exhaustion.

### Section G: Security Reviews (061–070)
- 061: App submission integrity and manifest validation.
- 062: Independent reviewer approval required.
- 063: Critical security vulnerability blocks release.
- 064: Missing privacy policy blocks publication.
- 065: Unauthorized data processing region blocks release.
- 066: Compromised publisher immediately suspended.
- 067: Reviewer conflict-of-interest control (no self-approval).
- 068: Fraudulent security claim rejected.
- 069: Unsupported official certification badge rejected.
- 070: Emergency token revocation across all gateways.

### Section H: App Lifecycle (071–080)
- 071: Upgrade to compatible new version.
- 072: Upgrade requesting additional scopes flagged.
- 073: Upgrade with scope expansion requires renewed consent.
- 074: Stale version update rejected via optimistic locking.
- 075: Failed upgrade rolled back to prior active version.
- 076: Complete app uninstall and token revocation.
- 077: Webhook subscription removal verification.
- 078: External data deletion limitation disclosed to admin.
- 079: Uninstall worker crash recovered via transaction log.
- 080: Marketplace outage leaves PMS 100% operational.

### Section I: Commerce & Settlements (081–090)
- 081: Free app installation without billing requirement.
- 082: Paid plan eligibility and subscription creation.
- 083: Duplicate app subscription prevented.
- 084: Exact integer minor-unit currency calculation.
- 085: Payment callback signature validation.
- 086: Chargeback state updates settlement ledger.
- 087: Refund causes proportional revenue-share clawback.
- 088: Duplicate developer payable prevented.
- 089: Unauthorized payout attempt rejected.
- 090: Settlement status remains UNKNOWN until authoritative verification.

### Section J: End-to-End Marketplace (091–100)
- 091: Publisher registers and verifies organization.
- 092: Publisher builds reference app in sandbox.
- 093: Manifest and security reviews pass.
- 094: App listing published to public catalog.
- 095: Hotel evaluates compatibility and prerequisites.
- 096: Authorized admin grants property-scoped consent.
- 097: OAuth connection becomes active.
- 098: App receives allowed scoped event.
- 099: Hotel revokes app and all access.
- 100: Evidence-backed marketplace release report compiled.
