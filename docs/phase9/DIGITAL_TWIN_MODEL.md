# Phase 9 — Digital Twin Domain Model
## Unified Logical Representation of Hotel Operations

### 1. Conceptual Framework
The Hotel Digital Twin is an in-memory, event-synchronized operational representation of a physical property. It mirrors verified real-time conditions across all hotel departments.

### 2. Core Entities & Topology
- **Property:** Root physical entity (`propertyId`, `organizationId`, `operatingTimezone`, `businessDate`).
- **Floors & Physical Rooms:** Room hierarchy with status (`CLEAN`, `DIRTY`, `INSPECTED`, `OUT_OF_ORDER`, `MAINTENANCE_BLOCKED`).
- **Occupancy & Stays:** Current in-house guests, pending arrivals, completed departures, and assigned room numbers.
- **Housekeeping Backlog:** Open tasks, priorities, assigned housekeepers, estimated cleaning durations, turnaround deadlines.
- **Maintenance Tickets:** Blocked rooms, equipment downtime, recurring failure tags, inspection schedules.
- **Staff Shifts & Capacity:** On-duty front desk, housekeeping, engineering, and F&B staff with shift start/end and active load.
- **F&B Outlets & KDS:** Restaurant tables, active Kitchen Display System orders, kitchen station queues, prep delays.

### 3. Freshness Tiers & State Health
The twin monitors its own event lag and assigns a health status to each projection:
- **`FRESH`**: State synchronized within 30 seconds of canonical events.
- **`DELAYED`**: Event lag between 30 and 120 seconds. Still operational with caution.
- **`STALE`**: Event lag exceeds 120 seconds. Autonomous actions are disabled; UI displays prominent warning banner.
- **`PARTIAL`**: Specific subsystems (e.g. POS or Maintenance) experiencing ingestion delay while other systems are fresh.
- **`UNAVAILABLE`**: Ingestion stream severed; twin is read-only or undergoing complete rebuild from canonical services.

### 4. Projection Rebuild Guarantee
In the event of cache loss or inconsistency, the Digital Twin supports a full deterministic rebuild by querying canonical Phase 1–8 tables (`rooms`, `reservations`, `housekeeping_tasks`, `maintenance_tickets`, `staff_shifts`).
