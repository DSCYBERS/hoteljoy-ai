# Phase 9 V2 — Digital Twin 2.0 Specification
## Derived Operational Representation, Reconciliation & Out-of-Order Handling

### 1. Architectural Scope
The Digital Twin 2.0 maintains a high-fidelity, in-memory projection of the physical hotel property:
- **Topology:** Property, floors, rooms, room types, physical status (`CLEAN`, `DIRTY`, `INSPECTED`, `OUT_OF_ORDER`, `MAINTENANCE_BLOCKED`).
- **Hospitality Flow:** Expected arrivals, expected departures, in-house guests, active reservations.
- **Service Backlog:** Housekeeping queues, maintenance work orders, guest service SLAs, restaurant tables, KDS orders.
- **Workforce Capacity:** On-duty staff, active shift windows, skills, assigned workload.

### 2. Reconciliation & Gap Detection
- Continuous reconciliation jobs periodically compare twin projections against canonical database tables.
- Discrepancies generate a `TwinReconciliationFinding` record and mark the affected property projection as `PARTIAL` or `DEGRADED`.
- Automated projection replay resolves sequence gaps using aggregate sequence numbers rather than wall-clock arrival timestamps.
