# Phase 4: Hotel Operations — Domain Model & State Machines

## 1. Physical Room Orthogonal State Model
A room's operational status is composed of four distinct, non-overlapping axes:

```
+----------------------------------------------------------------------------------------------------+
|                                    PHYSICAL ROOM STATE VECTORS                                     |
|                                                                                                    |
|  1. OCCUPANCY STATUS       2. HOUSEKEEPING STATUS    3. SERVICEABILITY       4. ASSIGNMENT         |
|     - VACANT                  - DIRTY                   - IN_SERVICE            - UNASSIGNED       |
|     - OCCUPIED                - IN_PROGRESS             - OUT_OF_ORDER          - ASSIGNED         |
|                               - CLEAN                   - OUT_OF_SERVICE                           |
|                               - INSPECTED                                                          |
+----------------------------------------------------------------------------------------------------+
```

### Readiness Formula:
$$\text{Room Ready For Check-in} \iff (\text{Occupancy} == \text{VACANT}) \land (\text{Housekeeping} \in \{\text{INSPECTED}, \text{CLEAN}\}^*) \land (\text{Serviceability} == \text{IN_SERVICE})$$
*\*Subject to property-level policy: standard hotels require `INSPECTED`, budget properties may permit `CLEAN`.*

---

## 2. Front Desk Check-in & Checkout State Transitions
- **Check-in Prerequisites**:
  1. Reservation status is `confirmed`.
  2. Room is physically `VACANT`.
  3. Room is `IN_SERVICE`.
  4. Room housekeeping is `INSPECTED` (or `CLEAN` if policy allows).
  5. Guest identity verified.
- **Checkout Post-Actions**:
  1. Reservation status transitions to `checked_out`.
  2. Room occupancy transitions to `VACANT`.
  3. Room housekeeping automatically transitions to `DIRTY`.
  4. Turnover domain event `stay.checked_out` is emitted to Outbox.
  5. Housekeeping task is generated in queue.

---

## 3. Maintenance Ticket Lifecycle
```
[OPEN] -> [TRIAGED] -> [ASSIGNED] -> [IN_PROGRESS] -> [BLOCKED] -> [RESOLVED] -> [VERIFIED] -> [CLOSED]
```
- A maintenance worker can mark a ticket `RESOLVED`, but only a designated Supervisor / Front Desk Manager can transition to `VERIFIED` and release a room back to `IN_SERVICE`.

---

## 4. Restaurant POS & KDS Order Lifecycle
Order state is strictly decoupled from payment state:
- **Order States**: `CREATED` $\to$ `CONFIRMED` $\to$ `SENT_TO_KITCHEN` $\to$ `PREPARING` $\to$ `READY` $\to$ `SERVED` $\to$ `CLOSED` (or `CANCELLED`).
- **Payment States**: `UNPAID` $\to$ `PARTIALLY_PAID` $\to$ `PAID` (or `ROOM_CHARGED`, `REFUNDED`, `VOID`).

---

## 5. Stores & Immutable Stock Movement Ledger
- Stock balances are strictly **derived** from immutable movements:
$$\text{Current Balance} = \text{Opening Balance} + \sum \text{Receipts} - \sum \text{Issues} + \sum \text{Adjustments} - \sum \text{Waste}$$
- Direct field overwrites of item quantities are strictly barred. Every inventory change requires an authorized `StockMovementRecord`.
