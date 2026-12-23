# Phase 15 V2: State Machine Verification & Forbidden Transitions
## AI Hotel OS Production Assurance & Launch Authority

### 1. State Machine Rigor
In a distributed hotel management system, state corruption (e.g. checking in a cancelled reservation, posting charges to a checked-out folio, or issuing a digital key to an unverified guest) introduces severe liability. The platform models every entity as a strict deterministic finite state machine (FSM).

---

### 2. Valid and Forbidden State Transitions

```
[INQUIRY] ──► [CONFIRMED] ──► [CHECKED_IN] ──► [CHECKED_OUT] (Terminal)
    │              │
    ▼              ▼
[CANCELLED]   [NO_SHOW] (Terminal)
(Terminal)
```

| State Machine Entity | Valid States | Permitted Transitions | Strictly Forbidden Transitions | Invariant Check |
|---|---|---|---|---|
| **Reservation FSM** | `INQUIRY`, `CONFIRMED`, `CHECKED_IN`, `CHECKED_OUT`, `CANCELLED`, `NO_SHOW` | `INQUIRY` $\rightarrow$ `CONFIRMED`<br>`CONFIRMED` $\rightarrow$ `CHECKED_IN`, `CANCELLED`, `NO_SHOW`<br>`CHECKED_IN` $\rightarrow$ `CHECKED_OUT` | `CHECKED_OUT` $\rightarrow$ `CHECKED_IN`<br>`CANCELLED` $\rightarrow$ `CHECKED_IN`<br>`NO_SHOW` $\rightarrow$ `CHECKED_OUT` | Illegal transition throws `INVALID_STATE_TRANSITION` and rolls back transaction. |
| **Folio Billing FSM** | `OPEN`, `SETTLING`, `CLOSED` | `OPEN` $\rightarrow$ `SETTLING`<br>`SETTLING` $\rightarrow$ `CLOSED`<br>`CLOSED` $\rightarrow$ (Locked) | `CLOSED` $\rightarrow$ `OPEN`<br>Any room charge posted against `CLOSED` folio | Rejected with `FOLIO_LOCKED` error. |
| **Payment Finality FSM** | `INITIATED`, `AUTHORIZED`, `CAPTURED`, `SETTLED`, `REFUNDED`, `FAILED`, `UNKNOWN` | `INITIATED` $\rightarrow$ `AUTHORIZED`, `FAILED`<br>`AUTHORIZED` $\rightarrow$ `CAPTURED`<br>`CAPTURED` $\rightarrow$ `SETTLED`, `REFUNDED` | `FAILED` $\rightarrow$ `CAPTURED`<br>`UNKNOWN` $\rightarrow$ Auto-refund without gateway query | Idempotent webhook verification required. |
| **OTA Inbox FSM** | `PENDING_VALIDATION`, `QUEUED`, `PROCESSING`, `CONFIRMED`, `HELD_MAPPING_ERROR`, `OVERBOOKING_REJECTED` | Linear forward pipeline with explicit quarantine on error | `HELD_MAPPING_ERROR` $\rightarrow$ `CONFIRMED` without operator mapping resolution | Quarantined bookings do not decrement inventory. |
| **Edge Command FSM** | `STAGED`, `DISPATCHED`, `ACKNOWLEDGED`, `EXECUTED`, `EXPIRED`, `REJECTED_SAFETY_CLAMP` | `STAGED` $\rightarrow$ `DISPATCHED`<br>`DISPATCHED` $\rightarrow$ `EXECUTED`, `EXPIRED` | Executing command with age $> 60\text{s}$ | TTL expiry drops stale actuation requests. |
