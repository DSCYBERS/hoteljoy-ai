# AI Hotel OS — OTA Channel Provider Capability & Approval Matrix

Authoritative registry of supported OTA channels, certification requirements, credential protocols, and operational states.

> [!IMPORTANT]
> In accordance with project invariants: Real connections must be gated by official credentials, partner access, contractual agreements, and certification requirements. No provider may be marked "Live" or "Connected" without verified external credentials.

---

## 1. Provider Status Summary

| Provider | Integration Type | Connectivity Model | Required Credentials | Capability State | Approval Status |
|---|---|---|---|---|---|
| **Booking.com** | Direct XML / Connectivity API | Two-way ARI + Reservations | Partner ID, Machine Account Key, Property ID | `BLOCKED_EXTERNAL` | Awaiting Partner Contract |
| **Expedia Group** | Partner Central API | Two-way QuickConnect | API Key, Secret, Hotel ID | `BLOCKED_EXTERNAL` | Awaiting Certification |
| **Agoda** | YCS Connectivity API | Two-way ARI Push + Pull | YCS API Token, Hotel Code | `BLOCKED_EXTERNAL` | Awaiting Onboarding |
| **Airbnb** | Software Partner API | Two-way Sync (OAuth2) | Client ID, Client Secret, OAuth Token | `BLOCKED_EXTERNAL` | Awaiting App Approval |
| **MakeMyTrip / Goibibo** | IngoMMT Partner API | Push ARI + Webhook Booking | IngoMMT API Key, Vendor Code | `BLOCKED_EXTERNAL` | Awaiting Enterprise Agreement |
| **Trip.com** | Connectivity Gateway | Two-way Push/Pull | API Key, Supplier ID | `BLOCKED_EXTERNAL` | Awaiting Supplier Account |
| **Google Hotels** | Google Hotel Center Feed | Feed Export + Transaction API | Hotel Center Account, Partner Feed ID | `BLOCKED_EXTERNAL` | Awaiting Feed Approval |

---

## 2. Capability Definitions

- `BLOCKED_EXTERNAL`: Provider integration code exists in repository, but live connection is gated by external commercial contract, legal agreements, or production credentials.
- `PENDING_CREDENTIALS`: Adapter is built and sandbox-certified; awaiting client/hotelier credential entry.
- `SANDBOX_VERIFIED`: Successfully executed test transactions in the provider's official sandbox environment.
- `CERTIFIED_LIVE`: Full two-way ARI and reservation synchronization verified in production with active rate parity and outbox reconciliation.

---

## 3. Provider Architecture Specifications

### A. Booking.com
- **Protocol:** HTTPS REST / XML via Booking.com Connectivity API v2.
- **Outbox Invariant:** Price updates, availability counts, and minimum stay restrictions must be delivered with monotonic timestamps.
- **Inbox Invariant:** Inbound reservations must be parsed, deduplicated against `booking_id`, and immediately acknowledged with reservation confirmation number.

### B. Expedia Group
- **Protocol:** Expedia Partner Solutions (EPS) / QuickConnect REST APIs.
- **Outbox Invariant:** Single-inventory rate changes must include meal plan codes and tax inclusive/exclusive flags.
- **Reconciliation:** Hourly inventory drift checks against Expedia inventory cache.

### C. Airbnb
- **Protocol:** Airbnb Host API v2 (OAuth 2.0 PKCE).
- **Outbox Invariant:** Sync listing amenities, cancellation policies, and instant book settings.
- **Webhooks:** Instant notification for reservation requests and guest alterations.

---

## 4. Security & Isolation Controls

1. **Credential Encryption:** All OTA credentials (passwords, tokens, client secrets) are encrypted with AES-256-GCM using `OTA_CREDENTIAL_KEY` before being stored in the database.
2. **Never in Drafts:** No API secret or OTA token may ever be stored in unencrypted client-side setup drafts or log outputs.
3. **Tenant Scoping:** All channel mappings are strictly bound to `(tenant_id, property_id)`. Cross-property leakage is prohibited.
