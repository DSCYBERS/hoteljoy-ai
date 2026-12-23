# Phase 9 — What-If Simulation Engine
## Discrete-Event Counterfactual Operational Simulator

### 1. Overview
The Simulation Engine provides a sandboxed operational workbench for general managers, revenue directors, and operations leads to test high-impact scenarios before applying operational or staffing adjustments.

### 2. Supported Scenario Categories
1. **`HIGH_OCCUPANCY`**: 95%+ occupancy pressure test with compressed room turnarounds.
2. **`DELAYED_CHECKOUT`**: High concentration of late checkouts (14:00+) impacting afternoon check-in readiness.
3. **`HOUSEKEEPING_STAFF_SHORTAGE`**: Unexpected 30-50% staff absenteeism on peak changeover days.
4. **`MAINTENANCE_ROOM_OUTAGE`**: Unplanned HVAC or plumbing failure forcing immediate room relocations.
5. **`RESTAURANT_DEMAND_SPIKE`**: Large banquet or external walk-in surge overloading kitchen prep lines.
6. **`LATE_GROUP_ARRIVAL`**: Tour group of 40 rooms arriving simultaneously at 21:00.
7. **`BOOKING_CANCELLATION_SPIKE`**: Extreme cancellation rate following airline disruptions or bad weather.
8. **`RESOURCE_ALLOCATION_CHANGE`**: Testing modified housekeeping floor assignments and shift start times.

### 3. Simulation Execution Model
- **Input Snapshot:** Cloned read-only slice of the Digital Twin at a specific baseline business date/time.
- **Deterministic Parameter Matrix:** Explicit deltas (arrival time shifts, cleaner count, room outage IDs).
- **Zero-Mutation Guarantee:** All simulations execute in memory or write to ephemeral `simulation_runs` records. They cannot write to canonical reservation, room, or accounting tables.
- **Clear UI Tagging:** Every simulated output is tagged `SIMULATED — NOT APPLIED TO HOTEL` with explicit assumption logs.
