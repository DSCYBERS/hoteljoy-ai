# Phase 4 Enterprise: Hotel Operations Super Hub — System Architecture

## 1. Executive Summary & Mission
The Hotel Operations Super Hub is a unified, enterprise-grade Hotel Operating System (OS) connecting all hotel departments (Front Desk, Night Audit, Room Allocation, Housekeeping, Engineering/Maintenance, Multi-Outlet Restaurant POS, Kitchen Display Systems, In-Room Dining, Minibar, Spa, Banquets & Events, Stores & Procurement, and Financial Cashier Reconciliation) into a single, highly available, and resilient architecture.

The platform is designed to scale from single independent boutique hotels to multi-property luxury resorts and hotel chains while operating on self-hostable infrastructure without dependency on paid third-party hotel software.

---

## 2. Five-Layer Architecture Model

```
+----------------------------------------------------------------------------------------------------+
|                                    LAYER 1: USER EXPERIENCES                                       |
|  - Front Desk Control Tower & Room Rack                                                            |
|  - Housekeeping Mobile Attendant & Supervisor Board                                                |
|  - Multi-Outlet Restaurant POS & Table Management                                                  |
|  - Kitchen Display System (KDS) & Prep Stations                                                   |
|  - In-Stay Guest Digital Concierge & Mobile Portal                                                 |
|  - Night Audit Console & Cashier Reconciliation                                                    |
|  - Banquet & Events BEO Manager                                                                    |
|  - Stores, Recipes & Procurement Workspace                                                         |
|  - AI Operations Supervisor & Approval Gateway                                                     |
+----------------------------------------------------------------------------------------------------+
                                                  |
                                                  v
+----------------------------------------------------------------------------------------------------+
|                                    LAYER 2: HOTEL DOMAIN SERVICES                                  |
|  - Stays & Reservation Domain (PMS / CRS)                                                          |
|  - Physical Room State Engine (Occupancy / Housekeeping / Serviceability / Assignment)              |
|  - Intelligent Advisory Room Allocation Engine                                                     |
|  - Unified Folio & Multi-Department Financial Posting                                              |
|  - Multi-Outlet POS & Table Orders                                                                 |
|  - Kitchen KOT Routing & Preparation Timers                                                        |
|  - Stores & Recipe-Driven Stock Movement Ledger                                                    |
|  - Asset Registry & 8-Stage Work Order Lifecycle                                                   |
|  - Staff Shifts, Rosters & Department Handovers                                                    |
|  - Banquet Venues & Catering Orders                                                                |
+----------------------------------------------------------------------------------------------------+
                                                  |
                                                  v
+----------------------------------------------------------------------------------------------------+
|                                  LAYER 3: WORKFLOW & POLICY ENGINE                                 |
|  - Business Date & Night Audit State Machine (Precheck -> Review -> Posting -> Reconcile -> Close) |
|  - Operational SLA Monitoring Engine (On-Time / At-Risk / Breached / Resolved)                     |
|  - Four-Eyes Financial & Rate Override Approval Gateway                                            |
|  - Transactional Outbox & Event Pipeline                                                           |
|  - Offline-Assisted Sync & Conflict Reconciliation Policy                                          |
+----------------------------------------------------------------------------------------------------+
                                                  |
                                                  v
+----------------------------------------------------------------------------------------------------+
|                                      LAYER 4: AI & INTELLIGENCE                                    |
|  - 8 Specialized Operational Agents (Supervisor, Front Desk, Housekeeping, Maintenance,            |
|    Kitchen, Guest Service, Inventory, Night Audit) with strict tool allowlists                     |
|  - Evidence-linked exception detection and task reprioritization                                  |
|  - Strict human authorization boundary for financial reversals, refunds, and room releases         |
+----------------------------------------------------------------------------------------------------+
                                                  |
                                                  v
+----------------------------------------------------------------------------------------------------+
|                                    LAYER 5: CORE INFRASTRUCTURE                                    |
|  - PostgreSQL 16 (Row-Level Security, Tenant Isolation, Integer Minor Units)                       |
|  - TanStack Start / Nitro / React 19 Full-Stack Framework                                          |
|  - Server-Sent Events (SSE) Real-Time Operations Bus                                               |
|  - Hardware Adapter Gateway & Bridge Simulators (Printers, Cash Drawers, Door Locks)               |
+----------------------------------------------------------------------------------------------------+
```

---

## 3. Integration with Prior Phases
- **Phase 1 (PMS/CRS Core)**: Supplies canonical reservations, stay folios, room types, and user identity.
- **Phase 2 (OTA Channel Manager)**: Receives canonical inventory reductions during room outages (`OUT_OF_SERVICE`) and night audit availability updates.
- **Phase 3 (Revenue Command Center)**: Consumes real-time stay pickup, ADR, RevPAR, and department revenue for predictive dynamic pricing and forecasting.
- **Phase 4 Enterprise (Operations Super Hub)**: Manages physical hotel execution, guest billing, department logistics, and daily financial closeout.
