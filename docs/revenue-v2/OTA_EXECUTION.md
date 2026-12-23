# Revenue Command Center V2 — Safe Rate Execution & OTA Distribution Tracking

## 1. Overview
The Pricing Execution Service ensures that approved rate changes transition safely into PMS database tables and downstream OTA channels without race conditions, duplicate mutations, or silent sync dropouts.

---

## 2. Execution Flow & Transaction Boundaries

```
[Approved Proposal]
        |
        v
[Validate Idempotency Key & Rate Version Tokens]
        |
        v
[BEGIN TRANSACTION]
  |-- Check optimistic lock versions on room_rates
  |-- Update PMS room_rates records
  |-- Mark Proposal Status as EXECUTING / EXECUTED
  |-- Insert Outbox Records (REVENUE_RATE_CHANGED event)
[COMMIT TRANSACTION]
        |
        +---> Internal PMS Rate is immediately LIVE
        |
        v
[Outbox Dispatcher Asynchronously Polls]
        |
        +---> Booking.com Adapter (Channel Distribution)
        +---> Expedia Adapter
        +---> Agoda Adapter
        +---> Direct Booking Cache Invalidation
        |
        v
[Channel Status Tracking]
  - BLOCKED (Channel credentials down or mapping invalid)
  - QUEUED (Outbox entry pending pickup)
  - SENDING (HTTP request in flight to OTA API)
  - ACKNOWLEDGED (OTA 200 OK received with sync token)
  - VERIFIED (OTA price verified via audit probe)
  - FAILED (OTA API returned 4xx/5xx or timeout)
  - UNKNOWN (Network dropped during handshake; queued for reconciliation)
```

---

## 3. Idempotency & Optimistic Concurrency Control

### 3.1 Idempotency Key
- Each execution payload must include an `idempotencyKey` formatted as `exec_<proposalId>_<timestamp>_<sha256>`.
- If an execution request arrives with a previously recorded key, the system returns the existing execution receipt without executing duplicate updates.

### 3.2 Optimistic Rate Version Locking
- Each room rate row contains a `version` integer incremented on every change.
- The proposal records the base `expectedRateVersion` at creation time.
- If `currentRateVersion != expectedRateVersion`, execution is aborted with `ERR_RATE_VERSION_CONFLICT`.

---

## 4. OTA Channel Status Lifecycle & Disparity Recovery
1. **Partial Failure Handling**: If PMS updates successfully and 2 out of 3 OTA channels acknowledge, the proposal is marked `EXECUTED_WITH_PARTIAL_FAILURES`.
2. **Incident Creation**: The failing channel generates an entry in the **Distribution Incident Center**.
3. **Automatic Retry with Exponential Backoff**: Retries are scheduled at intervals of 1m, 5m, 15m, 30m, and 1h.
4. **Stale Rate Circuit Breaker**: If 3 consecutive updates fail for an OTA channel, the channel is marked `QUARANTINED` to prevent rate disparity from causing unauthorized guest reservations.
