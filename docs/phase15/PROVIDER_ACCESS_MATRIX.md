# Provider Access Matrix & Partner Interface Registry
## AI Hotel OS Production Assurance & Governance

### 1. Truth in Provider Status
In hospitality technology, mistaking simulated API responses for certified production access leads to disastrous go-live failures. This registry classifies every external partner integration across four verified stages:

1. `ADAPTER_IMPLEMENTED`: Data models, payload serializers, and error handlers written and unit-tested.
2. `SANDBOX_AVAILABLE`: Connectivity and schema verified against official partner sandbox / test environments.
3. `CERTIFICATION_IN_PROGRESS`: Official vendor test harness executed; formal review with partner certification engineers underway.
4. `PROVIDER_APPROVED`: Production API keys provisioned, dual-publishing cleared, commercial agreements ratified.

---

### 2. Comprehensive Provider Connectivity Matrix

| Provider Category | Vendor / Network | Protocol / API Standard | Status | Verified Capabilities | Outstanding Requirements for Go-Live |
|---|---|---|---|---|---|
| **OTA Channels** | Booking.com | B.XML / REST Connectivity API v2 | `SANDBOX_AVAILABLE` | ARI push, inbound booking polling/webhooks, room mapping | Final provider certification suite sign-off |
| **OTA Channels** | Expedia Partner Solutions | EPS Rapid API v3 / Product API | `SANDBOX_AVAILABLE` | Availability & Rates push, notification webhook | Commercial partner contract execution |
| **OTA Channels** | Agoda | YCS XML / Supply API | `SANDBOX_AVAILABLE` | Room rate distribution, booking cancellation sync | Pre-production certification batch test |
| **OTA Channels** | MakeMyTrip | Ingot v2 JSON API | `ADAPTER_IMPLEMENTED` | ARI bulk sync, booking acknowledgment | Sandbox test harness access credentials |
| **OTA Channels** | Trip.com (Ctrip) | Global Open Platform API | `ADAPTER_IMPLEMENTED` | Room inventory sync, folio pricing validation | Partner developer onboarding |
| **Payment Gateways** | Stripe Payments | Stripe Connect / PaymentIntents API | `PROVIDER_APPROVED` | Webhook verification, 3D Secure, partial refunds | Production merchant KYC activation |
| **Payment Gateways** | Adyen | Terminal API / Checkout API | `SANDBOX_AVAILABLE` | Pay-at-desk terminal integration, card tokenization | Live terminal terminal ID provisioning |
| **Hardware Locks** | Salto Systems | Salto Space / JustIN Mobile API | `SANDBOX_AVAILABLE` | BLE digital key generation, lock access grant | Edge gateway local broker pairing |
| **Hardware Locks** | Assa Abloy | Visionline / Mobile Access API | `SANDBOX_AVAILABLE` | NFC/BLE credential provisioning | On-premise Visionline server IP whitelist |
| **Building IoT** | BACnet / Modbus | BACnet MSTP/IP & Modbus RTU | `SANDBOX_AVAILABLE` | Thermostat setpoint control, energy telemetry | Edge physical gateway device installation |
| **Fiscal / Invoicing** | GST e-Invoicing (NIC) | IRP JSON API / e-Way Bill | `SANDBOX_AVAILABLE` | Signed QR code generation, IRN generation | Production GSP digital certificate |

---

### 3. Gating Rules for Launch
1. **Never Falsify Green Badges**: UI dashboards must explicitly render `SANDBOX_AVAILABLE` as a yellow caution indicator, never a green certified badge.
2. **Channel Activation Guard**: A channel cannot be switched to `ACTIVE` state on a live property until the provider state is certified as `PROVIDER_APPROVED` and commercial property mappings are locked.
