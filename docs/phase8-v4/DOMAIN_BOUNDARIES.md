# Phase 8 V4 — Domain Boundaries & Separation of Concerns
## Control Plane, Regional Data Plane & Integration Plane Matrix

### 1. Responsibility Matrix

| Subsystem | Owning Plane | Primary Data Entities | Invariants & Boundary Rules |
|---|---|---|---|
| **Developer Trust & Verification** | Global Control Plane | `DeveloperOrganization`, `DeveloperMembership` | Developer credentials never grant automatic access to hotel data. |
| **Marketplace Catalog & Review** | Global Control Plane | `MarketplaceApplication`, `AppVersionManifest` | Approved versions are strictly immutable. Only `PUBLISHED` apps can be installed. |
| **Policy & Consent Registry** | Integration Plane | `AppInstallation`, `AppPermissionGrant` | Installation does not imply unrestricted database access. |
| **OAuth Authorization Server** | Integration Plane | `OAuthClient`, `OAuthToken`, `RefreshTokenFamily` | Short-lived tokens (900s), PKCE mandatory, single-use refresh token rotation. |
| **Public API Gateway** | Integration Plane | `APIClientQuotas`, `RateLimitBucket` | RFC 9457 errors, field-level data minimization, no raw database exposure. |
| **Event Delivery Network** | Integration Plane | `CloudEventEnvelope`, `WebhookSubscription`, `DLQ` | HMAC-SHA256 signatures, OWASP SSRF destination filtering, at-least-once delivery. |
| **Hotel Reservations & Stays** | Regional Data Plane | `Reservation`, `PhysicalRoom`, `StayRecord` | Single authoritative write region per property; leader fencing on failover. |
| **Hotel Folios & Billing** | Regional Data Plane | `Folio`, `FolioCharge`, `PaymentTransaction` | Integer cents arithmetic; zero mixed ledgers between guest and platform billing. |
| **Hardware Local Bridge** | Regional Data Plane | `HardwareDevice`, `DeviceCommand`, `PairingKey` | No inbound open router ports; door locks verify active stay, room, guest, and time window. |
| **AI Extensions** | Integration Plane | `AIExtensionDeclaration`, `ToolExecutionBudget` | Prompt injection firewall; human-in-the-loop approval required for financial actions. |
| **Marketplace Billing** | Global Control Plane | `MarketplaceSubscription`, `PartnerSettlement` | 5 distinct financial ledgers; 80/20 revenue share calculation. |
