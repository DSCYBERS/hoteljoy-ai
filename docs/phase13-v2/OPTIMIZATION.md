# PHASE 13 V2 — ADVANCED SHIFT OPTIMIZER 2.0
## Constraint Satisfaction Programming & Multi-Objective Alternatives

### 1. CP-SAT Constraint Architecture
The optimizer uses a deterministic constraint satisfaction engine (evaluating hard rules and soft objectives) without black-box neural hallucinations.

#### Hard Constraints (Must NEVER be violated):
1. **No Overlapping Shifts:** An employee cannot be scheduled on multiple shifts concurrently.
2. **Rest Period Invariant:** Minimum continuous rest interval (e.g. 12h in India, 11h in EU) between consecutive shifts.
3. **Weekly Hours Ceiling:** Cumulative scheduled hours cannot exceed statutory limits (e.g., 48 hours/week).
4. **Qualification Gating:** Restricted tasks (Hazardous Chemicals, HVAC, Electrical) require active, unexpired certifications.
5. **Approved Leave Exclusion:** Shifts cannot overlap with approved sick, casual, or earned leave.
6. **Property Authorization:** Staff can only be scheduled at properties where they hold active primary or approved secondary relief assignments.

#### Multi-Objective Formulation:
The solver evaluates alternative candidate schedules:
- **Plan A (Max Coverage):** Prioritizes department staffing fulfillment and service level reliability.
- **Plan B (Min Labor Cost):** Optimizes shift templates to minimize non-essential overtime and premium penalties.
- **Plan C (Max Continuity & Preferences):** Prioritizes employee availability preferences, minimizes consecutive closing-opening turnarounds, and preserves stable shift patterns.

### 2. Infeasibility Reporting
When constraints cannot be satisfied with available staff, the optimizer explicitly reports `INFEASIBLE`, detailing the exact unsatisfied constraints (e.g. "Missing certified HVAC technician for night shift") rather than generating a false or illegal schedule.
