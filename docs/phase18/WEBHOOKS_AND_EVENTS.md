# Phase 18: Webhooks & Event Distribution
## Scoped Subscriptions, HMAC Signing & Dead-Letter Recovery

### 1. Scoped Event Catalog
Marketplace applications can subscribe to specific operational business events:
- `reservation.status.changed`: Reservation confirmed, checked-in, or cancelled.
- `housekeeping.task.updated`: Room cleaned, inspection passed, or priority clean requested.
- `guestservice.request.created`: Room service or maintenance ticket opened.
- `invoice.status.changed`: Folio finalized, balance paid, or refund recorded.
- `integration.health.changed`: Operational degradation alert.

### 2. Security & Delivery Controls
1. **Cryptographic HMAC Signatures:** Every dispatch includes `X-HotelJoy-Signature-256`, generated via HMAC-SHA256 of timestamp + payload using the application's unique webhook secret.
2. **Replay Protection:** Includes `X-HotelJoy-Timestamp` (rejected if drift > 300 seconds).
3. **Payload Minimization:** Personal identifiers are omitted unless the app carries approved `hotel.guest.profile.read` scope; events transmit canonical IDs and status transitions.
4. **Exponential Backoff & Dead-Letter Queue (DLQ):** Failed delivery attempts retry with exponential jitter over 24 hours. After 10 consecutive failures, the webhook enters `DEAD_LETTERED` and alerts the developer.
