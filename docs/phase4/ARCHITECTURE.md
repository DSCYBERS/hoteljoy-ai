# Phase 4: Hotel Operations & Guest Experience OS — System Architecture

## 1. Executive Summary
Phase 4 unifies all internal hotel departments (Front Desk, Housekeeping, Engineering/Maintenance, Food & Beverage POS, Kitchen Display System, Room Service, Stores & Inventory, Purchasing, Guest Relations, and Staff Workforce) into one high-reliability operating environment.

Phase 4 builds directly on top of Phase 1 (PMS/CRS/Folios), Phase 2 (OTA Channel Manager), and Phase 3 (Revenue Command Center). It eliminates disconnected siloed applications, prevents duplicate financial ledgers, and guarantees end-to-end operational visibility.

---

## 2. High-Level Subsystem Topology

```
+-------------------------------------------------------------------------------------------------------------------------+
|                                              GUEST TOUCHPOINTS & COMMERCE                                               |
|  +-------------------------------+  +-------------------------------+  +---------------------------------------------+  |
|  | Guest Experience Portal       |  | In-Stay Room Service Ordering |  | Real-Time In-App Guest Messaging             |  |
|  | - Tokenized Access Session    |  | - Live Restaurant Menus       |  | - Service Requests & Luggage Assistance     |  |
|  | - Stay Info, Folio & Feedback |  | - Secure Charge-to-Room Post  |  | - Direct Concierge & Front Desk Chat        |  |
|  +-------------------------------+  +-------------------------------+  +---------------------------------------------+  |
+-------------------------------------------------------------------------------------------------------------------------+
                                                              |
                                                              v
+-------------------------------------------------------------------------------------------------------------------------+
|                                          DEPARTMENT OPERATIONAL WORKSPACES                                              |
|  +----------------------------+  +---------------------------+  +--------------------------+  +--------------------------+  |
|  | Operations Command Center  |  | Advanced Front Desk       |  | Housekeeping Board       |  | Maintenance & Assets     |  |
|  | - Hotel-wide KPI Dashboard |  | - Check-in / Checkout     |  | - Cleaning Task Queue    |  | - Work Order Lifecycle   |  |
|  | - Real-time Department SSE |  | - Room Readiness Gate     |  | - Checklists & Inspect   |  | - Room Outage Tracking   |  |
|  +----------------------------+  +---------------------------+  +--------------------------+  +--------------------------+  |
|  +----------------------------+  +---------------------------+  +--------------------------+  +--------------------------+  |
|  | Restaurant POS System      |  | Kitchen Display (KDS)     |  | Stores & Inventory       |  | Staff Workforce         |  |
|  | - Table & Counter Ordering |  | - Station Routing (Hot/Bar|  | - Immutable Stock Ledger |  | - Shifts & Roster        |  |
|  | - Split Bills & Room Charge|  | - Course Timers & Alerts  |  | - Purchasing & Receiving |  | - Attendance & Delegation|  |
|  +----------------------------+  +---------------------------+  +--------------------------+  +--------------------------+  |
+-------------------------------------------------------------------------------------------------------------------------+
                                                              |
                                                              v
+-------------------------------------------------------------------------------------------------------------------------+
|                                            CORE DOMAIN ENGINES (SERVER LAYER)                                           |
|  +--------------------------------------------------------------------------------------------------------------------+  |
|  | Physical Room State Engine: Disentangles Occupancy, Housekeeping, Serviceability, and Reservation Assignment        |  |
|  | Unified Folio & Accounting Engine: Exact integer arithmetic, transactional idempotency, audit trail                |  |
|  | AI Operations Supervisor: Evidence-linked operational assistance, exception detection, human authorization gate   |  |
|  | Durable Outbox & Event Pipeline: Transactional domain events (`stay.checked_out`, `room.dirty`, `kot.created`)   |  |
|  +--------------------------------------------------------------------------------------------------------------------+  |
+-------------------------------------------------------------------------------------------------------------------------+
                                                              |
                                                              v
+-------------------------------------------------------------------------------------------------------------------------+
|                                              PERSISTENCE & INFRASTRUCTURE                                               |
|  PostgreSQL (Prisma / Supabase RLS) · Docker Compose · Redis / Postgres Queue · Server-Sent Events (SSE) Bus            |
+-------------------------------------------------------------------------------------------------------------------------+
```

---

## 3. Core Architectural Principles
1. **One Source of Truth**: Room status, folios, inventory items, and guest orders reside in a single canonical schema. No independent or shadow databases.
2. **Disentangled Room States**: A physical room has 4 orthogonal axes of state:
   - Occupancy: `VACANT` vs `OCCUPIED`
   - Housekeeping: `CLEAN`, `DIRTY`, `IN_PROGRESS`, `INSPECTED`
   - Serviceability: `IN_SERVICE`, `OUT_OF_ORDER`, `OUT_OF_SERVICE`
   - Assignment: `UNASSIGNED`, `ASSIGNED`
3. **Financial Correctness**: Charges from restaurant, room service, minibar, or laundry post directly to the unified guest folio using idempotency keys, avoiding duplicate charges.
4. **Offline Resilience & Degradation**: Front desk check-ins and POS ordering remain fully operational during external OTA or third-party AI provider outages.
