# AI Hotel OS — Production Workflow Audit & Cross-Workspace State Machine

## 1. Verified Core Hospitality Workflow

```mermaid
sequenceDiagram
    autonumber
    participant OTA as Booking.com Simulator
    participant PMS as Canonical PMS
    participant FD as Front Desk Receptionist
    participant GP as Guest Portal
    participant POS as Restaurant POS
    participant FIN as Finance Manager
    participant HK as Housekeeping & Inspection
    participant ChannelMgr as Channel Manager ARI Outbox

    OTA->>PMS: Inbound Booking RES-OTA-9901 (Vikram Singhania, ₹13,000)
    PMS->>PMS: Idempotent Commit & GST Tax Calculation (12% = ₹1,560)
    FD->>PMS: Query Arrivals & Verify Guest ID
    FD->>PMS: Check-in Guest to Room 101 (State -> OCCUPIED, Keycard Issued)
    GP->>POS: Guest Orders In-Room Dining (₹1,450)
    POS->>PMS: Post Room-Charge to Unified Folio (+5% F&B GST = ₹72.50)
    FD->>PMS: Attempt Premature Checkout (REJECTED: Unsettled Balance > 0)
    FIN->>PMS: Verify & Settle Folio Balance (Tender Full Payment)
    FD->>PMS: Execute Checkout (Room 101 -> VACANT & DIRTY)
    HK->>HK: Housekeeper Completes 5-Point Sanitization Checklist
    HK->>HK: Supervisor Inspects Room (Score: 99% -> INSPECTED & READY)
    HK->>ChannelMgr: Trigger Operational Readiness Update
    ChannelMgr->>OTA: Queue Outbound ARI Message (Room 101 AVAILABLE)
```

---

## 2. Invariant Validation Matrix
- **Folio Settlement Gate**: Checkout is strictly blocked if unsettled folio balance > 0.
- **Physical Room Readiness Gate**: Check-in is blocked into dirty, uncleaned, or out-of-order rooms.
- **Supervisor Inspection Gate**: Housekeeper cleaning checklist must be accompanied by supervisor signoff before sellable inventory is published.
- **Idempotency Gate**: Duplicate inbound callbacks with matching idempotency keys do not create duplicate reservations or charges.
