# Cross-Domain Integration Map & Critical Paths
## AI Hotel OS Production Assurance & Architecture

### 1. Integration Topology Overview
The AI Hotel OS operates as an event-driven, multi-tenant modular monolith with asynchronous background workers and strictly partitioned domain contexts.

```
       [External OTA Channels] (Booking.com, Expedia, Agoda)
                   │
                   ▼  (Secure Webhook / ARI Sync)
     ┌─────────────────────────────┐
     │  Phase 8: OTA Channel Mgr   │
     │  - Rate / Inv Distribution  │
     │  - Inbound Booking Ingestion│
     └─────────────┬───────────────┘
                   │
                   ▼  (Idempotent Reservation Ingestion)
     ┌─────────────────────────────┐           ┌─────────────────────────────┐
     │   Phase 1-3: Core PMS & CRS │ ◄──────── │  Phase 4-5: Revenue Engine  │
     │   - Room Inventory Ledger   │           │  - Rate Elasticity & Rules  │
     │   - Stay Folios & Billing   │           └─────────────────────────────┘
     └──────┬───────────────┬──────┘
            │               │
      (Room Charges)   (Check-in / Key Issuance)
            │               │
            ▼               ▼
 ┌─────────────────┐ ┌───────────────────────────┐ ┌───────────────────────────┐
 │ Phase 7: POS    │ │ Phase 12: Guest Super App │ │ Phase 10: Building Edge   │
 │ - F&B & Outlets │ │ - Digital Key Access      │ │ - HVAC & Thermostat Sync  │
 │ - Room Settlement│ │ - Pre-Arrival Identity    │ │ - Energy Conservation     │
 └────────┬────────┘ └─────────────┬─────────────┘ └─────────────┬─────────────┘
          │                        │                             │
          └───────────┬────────────┴─────────────────────────────┘
                      │
                      ▼  (Operational Events & Ledger Postings)
     ┌─────────────────────────────────────────────────────────────┐
     │ Phase 11: Enterprise General Ledger & Accounting ERP       │
     │ - Double-Entry Balancing Engine                             │
     │ - AR/AP, Night Audit Settlement, Bank Reconciliation        │
     └──────────────────────────────┬──────────────────────────────┘
                                    │
                                    ▼  (Certified Financial & Operational Marts)
     ┌─────────────────────────────────────────────────────────────┐
     │ Phase 14: Executive Intelligence Fabric & Trust Firewall    │
     │ - Semantic KPI Definitions (RevPAR, ADR, GOPPAR)            │
     │ - Immutable Audit Records & Governed Decision Memory        │
     └─────────────────────────────────────────────────────────────┘
```

---

### 2. The Critical Booking-to-Accounting Vertical Slice
The fundamental integrity test of the hospitality platform is the 12-step transactional chain:

1. **OTA Inbound Notification**: External OTA sends reservation payload to OTA Adapter.
2. **Channel Mapping & Translation**: Room type code, rate plan code, and guest data mapped to hotel internal IDs.
3. **Optimistic Inventory Allocation**: PMS room allocation engine verifies physical inventory availability under concurrent load with row-level locks.
4. **PMS Reservation Creation**: Stored in `reservations` table; unique confirmation code generated.
5. **OTA Synchronous Acknowledgment**: Strict 200 OK ACK with internal reservation ID returned to OTA within 3000ms.
6. **Digital Pre-Check-in & Key Allocation**: Guest verifies ID on Guest Super App (Phase 12); room access token minted.
7. **Front-Desk / Guest Check-in**: Reservation state transitions from `CONFIRMED` to `CHECKED_IN`. Room state transitions to `OCCUPIED`.
8. **POS Room Charge**: Guest dines at outlet (Phase 7); POS posts folio charge verifying active stay and non-zero credit balance.
9. **Guest Checkout & Folio Settlement**: Payment captured via payment gateway (Phase 9); folio balance reconciled to 0.
10. **General Ledger Journalization**: Phase 11 ERP writes double-entry journal entry:
    - *Debit*: Accounts Receivable / Cash in Transit
    - *Credit*: Room Revenue / Food & Beverage Revenue / Tax Payable
11. **Bank Settlement Fixture**: Clearing statement imported; auto-matched against gateway merchant payouts.
12. **Executive KPI Propagation**: Phase 14 intelligence models update daily RevPAR, TrevPAR, and GOP margin.
