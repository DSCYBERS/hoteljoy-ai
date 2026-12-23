# Phase 8 — Developer Platform & App Registry
## Developer Lifecycle, Manifest Verification, Versioning & Sandboxes

### 1. Developer Organization Lifecycle

```mermaid
stateDiagram-v2
    [*] --> REGISTERED : Submit Registration
    REGISTERED --> VERIFICATION_PENDING : Request Domain/Entity Verification
    VERIFICATION_PENDING --> VERIFIED : Passed Legal & Identity Review
    VERIFICATION_PENDING --> RESTRICTED : Suspicious or Incomplete Documentation
    VERIFIED --> SUSPENDED : Violation of Terms / Security Breach
    RESTRICTED --> VERIFIED : Remediated Evidence
```

### 2. Application Publishing State Machine

Every application published on the platform must advance through strict server-enforced milestones:

- **`DRAFT`**: Developer creates app metadata, redirect URIs, and requested scopes.
- **`SUBMITTED`**: Developer submits app for review with test reports and security questionnaire.
- **`SECURITY_REVIEW`**: Automated static analysis and security auditing (SSRF, scope minimization).
- **`CONTRACT_REVIEW`**: Contract tests executed in developer sandbox.
- **`TESTING`**: Verified against synthetic pilot tenants.
- **`APPROVED`**: Technical certification sign-off.
- **`PUBLISHED`**: Listed in the public Hospitality App Marketplace.
- **`PAUSED` / `DEPRECATED`**: Version freeze or deprecation notification period.
- **`REVOKED`**: Immediate global invalidation of active credentials and webhooks.

### 3. Application Permission Manifest Schema

```json
{
  "appId": "com.partner.hotelanalytics",
  "version": "1.2.0",
  "name": "OmniChannel Revenue Insights",
  "developerId": "dev_org_782190",
  "installationType": "EXTERNAL_API",
  "requestedScopes": [
    "property:read",
    "revenue:summary:read",
    "reservation:aggregate:read"
  ],
  "requestedEvents": [
    "revenue.snapshot.completed",
    "reservation.created"
  ],
  "dataPurpose": "Provide predictive occupancy and ADR analytics to general managers.",
  "dataRegion": "EU",
  "requiresApproval": true,
  "redirectUris": [
    "https://analytics.partner.example.com/oauth/callback"
  ]
}
```

### 4. Sandbox Isolation Rules

- Developer sandbox tenants contain purely synthetic hotel inventory, guests, and folios.
- Real production hotel data, reservations, and credit cards are strictly segregated from developer sandbox environments.
