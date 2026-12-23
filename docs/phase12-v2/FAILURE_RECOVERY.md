# Failure Recovery, Resilience & Circuit Breakers — Phase 12 V2

### 1. Resilience Patterns
Every external integration is protected by deterministic fallback protocols:

| Integration Point | Potential Failure Mode | Defensive Pattern | User/Staff Experience |
|---|---|---|---|
| **Lock Gateway** | IoT Cloud timeout / Door lock offline | Circuit breaker open (3 failures / 60s) | Super App renders "Digital Key Unavailable"; Front Desk kiosk generates RFID card. |
| **Payment Gateway** | Timeout on settlement charge | Idempotent transaction verification | Status `PAYMENT_PENDING_VERIFICATION`; retry with exponential backoff before alert. |
| **WhatsApp Meta API** | Out-of-window block / rate limit | Automatic failover cascade | Fallback to SMS, followed by urgent In-App push notification. |
| **POS / Kitchen System**| Order dispatch network partition | Local offline queue with replay | Order accepted locally with `QUEUED_FOR_KITCHEN`; guest notified of estimated prep time. |

### 2. Service Recovery Playbook
If a service failure occurs during a stay (e.g. key issue or delayed room readiness):
- Front Desk agent or supervisor is alerted on the Guest Experience Command Center.
- Automated service recovery voucher (e.g. \$25 F&B credit or late checkout) can be offered to the guest with one click.
