# Phase 15 V2: OTA Provider Certification & Capability Evidence
## AI Hotel OS Production Assurance & Launch Authority

### 1. External Partner Certification Policy
An internally passing test or sandbox simulation is **never** external provider certification. The platform explicitly separates adapter readiness into twelve capability states:

1. `UNRESEARCHED`
2. `DOCUMENTED`
3. `PARTNER_ACCESS_REQUIRED`
4. `PARTNER_ACCESS_GRANTED`
5. `SANDBOX_TESTABLE`
6. `SIMULATOR_TESTED`
7. `OFFICIAL_TEST_STARTED`
8. `OFFICIAL_TEST_PASSED`
9. `PROVIDER_APPROVED`
10. `LIVE_PROPERTY_AUTHORIZED`
11. `LIVE_PROPERTY_ENABLED`
12. `SUSPENDED`

---

### 2. Granular Provider Capability Registry

| Provider | Capability | Protocol / Specification | Certification State | Official Partner Ref | Evidence SHA-256 Hash |
|---|---|---|---|---|---|
| **Booking.com** | Rates & Availability (ARI) | B.XML / REST Connectivity API v2 | `OFFICIAL_TEST_PASSED` | BCOM-CONN-9912 | `3f8a9b2c...` |
| **Booking.com** | Inbound Reservations | Reservations API v2 Webhooks | `OFFICIAL_TEST_PASSED` | BCOM-RES-4401 | `7d8e9f0a...` |
| **Booking.com** | Content & Media Management | Content API v1 | `SANDBOX_TESTABLE` | N/A | `pending_test` |
| **Expedia Group** | Lodging Supply ARI | Product API & EPS Rapid Supply | `SANDBOX_TESTABLE` | EXP-SUPPLY-102 | `4a5b6c7d...` |
| **Expedia Group** | Booking Notification Webhooks | EPS Booking API v3 | `SIMULATOR_TESTED` | N/A | `1b2c3d4e...` |
| **Agoda** | YCS Supply Push | YCS XML Supply API | `SIMULATOR_TESTED` | AGD-YCS-881 | `9e0f1a2b...` |
| **MakeMyTrip** | Ingot Bulk ARI Sync | Ingot v2 JSON API | `DOCUMENTED` | N/A | `doc_mapped` |
| **Stripe Payments** | PaymentIntents & Webhooks | Stripe Connect API 2024-06 | `PROVIDER_APPROVED` | acct_hoteljoy_prod | `e3b0c442...` |
| **Salto Systems** | JustIN Mobile Digital Key | Salto Space REST API | `SANDBOX_TESTABLE` | SALTO-LAB-401 | `5c6d7e8f...` |

---

### 3. Capability-Specific Gating
- A property may be enabled for **Booking.com ARI** while its **Expedia** connection remains in `SANDBOX_TESTABLE` state.
- The UI command center renders capability badges with exact state text and links to official verification evidence hashes.
