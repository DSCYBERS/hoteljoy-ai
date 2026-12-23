# Phase 8 — Global Operations & Reliability
## Dead-Letter Queues, Durable Webhooks, Worker Crash Recovery & Outage Isolation

### 1. Webhook Reliability Architecture

```mermaid
flowchart TD
    DomainEvent["Domain Event Emitted (e.g. reservation.created)"] --> Outbox[("Transactional Outbox")]
    Outbox --> Dispatcher["Durable Webhook Dispatcher"]
    Dispatcher --> Signer["HMAC-SHA256 Payload Signer"]
    Signer --> HTTPPost["POST to Registered Developer Endpoint"]

    HTTPPost -->|HTTP 2xx| Ack["Delivered & Logged"]
    HTTPPost -->|HTTP 4xx / 5xx / Timeout| Retry["Exponential Backoff Retry (Up to 5 Attempts)"]
    Retry -->|Max Attempts Exhausted| DLQ[("Dead Letter Queue (Quarantined)")]
    DLQ --> AdminReplay["Manual / Automated Operator Replay"]
```

### 2. Provider Outage Isolation

- If an external marketplace integration (e.g. guest messaging or accounting software) goes down:
  - Hotel guest check-ins, key encoding, direct bookings, and night audit operations proceed uninterrupted.
  - Outbound sync jobs are retained in durable queues until the partner endpoint recovers.
