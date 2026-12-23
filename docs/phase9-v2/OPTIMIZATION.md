# Phase 9 V2 — Constraint Optimization Engine
## Mathematical Foundations: CP-SAT Solver Rules, Feasibility & Heuristics

### 1. Hard Constraints (Non-Negotiable)
1. **Shift Legality:** Staff cannot be assigned tasks outside their scheduled shift start/end times.
2. **Break Windows:** Mandatory meal and rest breaks cannot be skipped or shortened.
3. **No Temporal Overlap:** A staff member cannot be scheduled for two concurrent tasks.
4. **Skill Matching:** Tasks requiring specialized credentials (e.g. electrical work, suite turnover) must match worker skills.
5. **Physical Room Safety:** Maintenance-blocked or quarantined rooms cannot be assigned to housekeeping or arriving guests.

### 2. Soft Objectives (Optimized)
- Minimize rooms failing 15:00 check-in readiness deadline.
- Minimize staff transit time between floors (clustering cleaners on contiguous floors).
- Balance workload evenly across on-duty workers (fairness variance minimization).
- Minimize projected overtime expenditure.

### 3. Solver Status Protocol
Returns: `OPTIMAL`, `FEASIBLE`, `INFEASIBLE`, `TIME_LIMIT`, or `ERROR`.
If `INFEASIBLE`, explicitly lists the conflicting constraints (e.g. "Shift capacity of 24 rooms is insufficient for 38 departures").
