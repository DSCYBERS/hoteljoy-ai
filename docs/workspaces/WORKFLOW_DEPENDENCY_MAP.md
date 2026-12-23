# AI Hotel OS — Operational Workflow Dependency Map

## 1. End-to-End Business Flow Diagram

```mermaid
flowchart TD
    OTA["OTA Manager: Maps Room BDC_DLX_01"] --> Booking["Booking.com: Simulates Inbound Booking RES-OTA-9901"]
    Booking --> PMS["PMS Reservation Committed (res_hg_9901)"]
    PMS --> Checkin["Receptionist: Checks in Guest Vikram to Room 101"]
    Checkin --> Occ["Room 101 State: OCCUPIED & ASSIGNED"]
    Occ --> Dining["Guest Portal: Orders Room Service (₹1,450)"]
    Dining --> Kitchen["Kitchen Display: Prepares Order & Dispatches"]
    Kitchen --> Folio["Unified Folio: Posts ₹1,450 + 5% GST to Folio"]
    Folio --> Settle["Finance Manager: Verifies Payment Settlement"]
    Settle --> Checkout["Receptionist: Executes Guest Departure"]
    Checkout --> Turnover["Room 101 State: VACANT & DIRTY"]
    Turnover --> HK["Housekeeper: Executes 5-Point Cleaning Checklist"]
    HK --> Inspect["Supervisor: Grades Inspection (Score: 98%)"]
    Inspect --> Ready["Room 101 State: INSPECTED & READY"]
    Ready --> ARISync["Channel Manager: Queues Outbound ARI Availability"]
    ARISync --> GMReport["General Manager: Reviews Daily Operations Audit"]
```

---

## 2. Dependency Rules & Blockers
1. **Check-in Dependency**: Requires physical room status `CLEAN` or `INSPECTED`. Cannot check into a room that is `DIRTY` or `OUT_OF_SERVICE`.
2. **Checkout Dependency**: Requires unsettled folio balance = 0 unless explicit corporate billing authorization or supervisor override is recorded.
3. **Room Readiness Dependency**: Requires cleaning checklist completion + supervisor inspection approval before status is sellable on OTA channels.
4. **Room Charge Dependency**: Requires guest status `checked_in` with active assigned room number before POS charges can be posted.
