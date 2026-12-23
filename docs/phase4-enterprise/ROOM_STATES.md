# Phase 4 Enterprise: Physical Room States & Intelligent Allocation

## 1. Orthogonal Room State Taxonomy

```
+----------------------------------------------------------------------------------------------------+
|                                      ORTHOGONAL ROOM AXES                                          |
|                                                                                                    |
|  AXIS 1: OCCUPANCY          AXIS 2: HOUSEKEEPING       AXIS 3: SERVICEABILITY    AXIS 4: ASSIGNMENT|
|  - VACANT                   - DIRTY                    - IN_SERVICE              - UNASSIGNED      |
|  - OCCUPIED                 - IN_PROGRESS              - OUT_OF_ORDER            - ASSIGNED        |
|                             - CLEAN                    - OUT_OF_SERVICE                            |
|                             - INSPECTED                                                            |
+----------------------------------------------------------------------------------------------------+
```

### Readiness Truth Table:
| Occupancy | Housekeeping | Serviceability | Assignment | Ready for Check-in? |
|---|---|---|---|---|
| VACANT | INSPECTED | IN_SERVICE | UNASSIGNED / Target | **YES** |
| VACANT | CLEAN | IN_SERVICE | UNASSIGNED / Target | **YES (if policy permits)** |
| VACANT | DIRTY | IN_SERVICE | Any | **NO (Turnover pending)** |
| VACANT | IN_PROGRESS | IN_SERVICE | Any | **NO (Cleaning in flight)** |
| OCCUPIED | Any | Any | Any | **NO (Occupied)** |
| Any | Any | OUT_OF_ORDER | Any | **NO (Maintenance repair)**|
| Any | Any | OUT_OF_SERVICE | Any | **NO (Structural outage)** |

---

## 2. Advisory Room Allocation Engine
The advisory engine evaluates pending arrivals and ranks eligible rooms based on:
1. **Category Exact Match**: Room type matches reserved category.
2. **Readiness Score**: `INSPECTED` rooms prioritized over `CLEAN`.
3. **Guest Preferences**: Floor level (high vs low floor), quiet zone, accessibility (ADA compliant).
4. **Housekeeping Efficiency**: Assigns rooms on floors where housekeeping teams are already stationed.
5. **Turnaround Buffer**: Prioritizes rooms vacant overnight rather than same-day back-to-back turnovers.

*Note: Room allocation suggestions are advisory. The final assignment executes atomically within a PMS transaction.*
