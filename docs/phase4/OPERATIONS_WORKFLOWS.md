# Phase 4: Hotel Operations — Operational Workflows & Edge Cases

## 1. End-to-End Operational Lifecycle

### 1.1 Turnover Workflow (Checkout $\to$ Housekeeping $\to$ Check-in)
```
[Guest Checkout at Front Desk]
         |
         v
[Validate Folio Balance == 0 (or approved direct bill)]
         |
         v
[Mark Reservation 'checked_out' + Room 'VACANT' & 'DIRTY']
         |
         v
[Emit Domain Event: stay.checked_out]
         |
         v
[Housekeeping Engine Spawns Cleaning Task]
         |
         v
[Housekeeper Starts -> Room 'IN_PROGRESS']
         |
         v
[Housekeeper Completes Checklist -> Room 'CLEAN']
         |
         v
[Supervisor Inspection Passed -> Room 'INSPECTED']
         |
         v
[Room State Engine flags 'READY FOR GUEST CHECK-IN']
```

---

## 2. In-Room Dining & Restaurant Folio Posting
1. Guest orders via `/guest/dining` or staff enters via POS.
2. System validates:
   - Stay is active (`status == 'checked_in'`).
   - Guest identity matches active room.
   - Room is not flagged with a credit hold.
3. KOT tickets are routed to Hot Kitchen, Cold/Pantry, and Bar stations.
4. Total charge (taxable base + 5% GST + optional service charge) is posted atomically to `folio_charges`.
5. Folio live balance updates immediately.
6. Repeated order submissions with identical `idempotencyKey` return the original confirmation without duplicate charge posting.

---

## 3. Maintenance Outage & Inventory Reconciliation
When equipment failure requires structural room shutdown:
1. Maintenance ticket created with severity `CRITICAL_OUTAGE`.
2. Room serviceability transitions to `OUT_OF_SERVICE`.
3. Canonical inventory engine reduces sellable room count for the outage dates.
4. OTA channel manager immediately flushes reduced availability to external distribution channels, preventing overbookings.
5. Upon repair and supervisor verification, room returns to `IN_SERVICE` and sellable inventory is safely restored.
