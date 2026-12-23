# Self-Owned OTA Channel Manager Certification & Sync Assurance
## AI Hotel OS Production Assurance & Governance

### 1. Architectural Scope
Phase 8 introduced our self-owned OTA Channel Manager, eliminating third-party distribution middleware costs ($0.50-$2.00 per booking). To operate safely at enterprise scale, our channel engine must adhere to strict distribution protocols, two-way state machines, and resilience patterns.

---

### 2. ARI (Availability, Rates & Inventory) Distribution Engine
The ARI engine guarantees that hotel room inventory and rate updates are synchronized to external OTA partners with sub-second latency and zero missed deltas.

```
 [PMS Room State Change] ──► [ARI Delta Calculator] ──► [Outbox Event Queue]
                                                              │
                    ┌─────────────────────────────────────────┴────────────────────────┐
                    ▼                                                                  ▼
          [Booking.com Worker]                                               [Expedia EPS Worker]
          - Rate Limiter (20 req/s)                                          - Rate Limiter (15 req/s)
          - Retry Backoff (Jittered)                                         - Circuit Breaker
          - Payload Hash Deduplication                                       - Idempotent Request Id
```

#### ARI Invariants & Controls:
- **Outbox Pattern**: Inventory updates are written transactionally with PMS reservation changes to an immutable outbox queue.
- **Payload Hash Deduplication**: Redundant ARI updates with identical room count and price are deduplicated before network transmission.
- **Adaptive Rate Limiting**: Exponential backoff with full jitter when partner endpoints return HTTP 429 Too Many Requests.
- **Dead Letter Queue (DLQ)**: Updates failing 5 consecutive attempts trigger an operational alert and freeze the channel's automated delta feed to prevent drift.

---

### 3. Inbound Booking Inbox State Machine
All inbound reservation notifications from OTAs pass through a deterministic state machine:

```
[Inbound Webhook Received] ──► [HMAC Signature Verified]
                                      │
                                      ▼
                             [Payload Validated] ──(Schema Error)──► [REJECTED_BAD_PAYLOAD]
                                      │
                                      ▼
                        [Duplicate Idempotency Check] ──(Match)──► [RETURN_EXISTING_ACK]
                                      │
                                      ▼
                          [Mapping Resolved (Room/Rate)] ──(Fail)──► [HELD_FOR_MANUAL_MAPPING]
                                      │
                                      ▼
                        [PMS Inventory Allocation Race]
                                ┌─────┴─────┐
                             (Success)   (Exhausted)
                                │           │
                                ▼           ▼
                        [CONFIRMED]     [OVERBOOKING_CONTAINMENT]
                                │           │
                                ▼           ▼
                        [OTA 200 ACK]   [OTA OVERBOOKING ALERT / RELOCATION]
```

#### Inbox States:
- `PENDING_VALIDATION`: Payload received, awaiting cryptographic signature check.
- `QUEUED`: Verified payload queued for worker processing.
- `PROCESSING`: PMS row-level lock acquired; room allocation in progress.
- `CONFIRMED`: Reservation created in core PMS; 200 OK ACK returned to OTA with internal reservation ID.
- `HELD_MAPPING_ERROR`: Unmapped room type or rate plan; alert sent to revenue manager; booking held in quarantined inbox.
- `ACK_DELIVERED`: Confirmed ACK receipt from OTA partner network.
- `FAILED_DEAD_LETTER`: Unrecoverable exception logged; manual remediation required.
