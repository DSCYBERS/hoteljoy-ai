# Phase 8 V4 — CloudEvents Webhook Protocol & Delivery Network
## CloudEvents 1.0 Specification, HMAC-SHA256 Signing, Exponential Backoff & DLQ

### 1. CloudEvents 1.0 Envelope Schema

```json
{
  "specversion": "1.0",
  "id": "evt_99812_20261118",
  "source": "https://api.hoteljoy.ai/properties/prop_paris_eiffel",
  "type": "com.hoteljoy.reservation.created",
  "datacontenttype": "application/json",
  "time": "2026-11-18T18:42:00Z",
  "data": {
    "bookingId": "bk_77810",
    "propertyId": "prop_paris_eiffel",
    "roomType": "DELUXE_SUITE",
    "checkInDate": "2026-12-01",
    "checkOutDate": "2026-12-05",
    "totalAmountCents": 120000,
    "currency": "EUR"
  }
}
```

### 2. Cryptographic Signing Headers

Every outbound webhook POST request includes:
- `x-hoteljoy-signature`: Hex-encoded `HMAC-SHA256(secretKey, rawPayloadBytes)`
- `x-hoteljoy-delivery-id`: Unique delivery attempt UUID
- `x-hoteljoy-event-id`: Deduplication event ID
- `x-hoteljoy-timestamp`: ISO 8601 creation timestamp

### 3. Delivery State Machine & DLQ Mechanics

```mermaid
flowchart TD
    Queued["QUEUED in Transactional Outbox"] --> Dispatch["HTTP POST with Timeout (5s)"]
    Dispatch -->|HTTP 2xx| Delivered["DELIVERED (Recorded in Audit)"]
    Dispatch -->|HTTP 4xx / 5xx / Timeout| Retry1["Attempt 1 Failed -> Wait 2s"]
    Retry1 --> Dispatch2["HTTP POST Attempt 2"]
    Dispatch2 -->|Failed| Retry2["Attempt 2 Failed -> Wait 8s"]
    Retry2 --> Dispatch3["HTTP POST Attempt 3"]
    Dispatch3 -->|Failed| DLQ[("DEAD_LETTER_QUEUE (Quarantined)")]
    DLQ --> Alert["Security / Operational Alert Emitted"]
    DLQ --> OperatorReplay["Manual / Scripted Operator Replay"]
```
