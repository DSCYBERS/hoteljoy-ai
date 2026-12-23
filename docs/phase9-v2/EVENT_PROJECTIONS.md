# Phase 9 V2 — Verified Event Projection Engine
## Out-of-Order Handling, Aggregate Version Sequencing & Idempotency

### 1. Ingestion Protocol
The projection engine consumes canonical domain events across all hotel domains:
- `reservation.created`, `reservation.modified`, `reservation.cancelled`
- `stay.checked_in`, `stay.checked_out`
- `room.state_changed`, `room.maintenance_blocked`
- `housekeeping.task_assigned`, `housekeeping.task_completed`
- `pos.order_created`, `kitchen.order_ready`
- `guest.request_created`, `guest.request_resolved`

### 2. Out-of-Order Resolution by Aggregate Version
When events arrive out of chronological arrival order, the projection engine compares the event's `aggregateVersion` against the projection's `currentVersion`:
- If `event.aggregateVersion <= currentVersion`, the duplicate/stale event is safely dropped idempotently.
- If `event.aggregateVersion == currentVersion + 1`, the event is projected immediately.
- If `event.aggregateVersion > currentVersion + 1`, a sequence gap is detected, placing the event into a holding queue while requesting replay of the missing sequence.
