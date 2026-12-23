# PHASE 13 V2 — WORKFORCE COVERAGE DIGITAL TWIN
## Real-Time Presence, Operational Workload & Predictive Shortage Signals

### 1. Digital Twin Derivation Pipeline
The Workforce Digital Twin maintains a real-time, event-sourced operational model of hotel staffing. It runs read-only projections derived from live system events:

```
[ PMS Arrivals / Departures / Occupancy ]
[ POS Restaurant Tables & Banquet Orders ]  ---> [ Workforce Demand Engine ]
[ Housekeeping Room Dirty / Inspect Queue ]               |
[ Maintenance Emergency Work Orders      ]               |
                                                         v
[ Roster Published Shifts                 ]  ---> [ Digital Twin Reconciler ] ---> [ Real-Time Coverage Twin ]
[ Geofenced Clock-Ins / Outs              ]               ^                             |
[ Approved Break Requests                 ]               |                             v
[ Emergency Leave Submissions             ] --------------+                    [ Department Shortage Alarms ]
```

### 2. Department-Specific Time Horizons
- **`NEXT_4_HOURS`**: Immediate floor coverage, overdue room turnarounds, banquet rush relief.
- **`NEXT_SHIFT`**: Handover readiness, night audit staffing, breakfast buffet prep.
- **`NEXT_DAY`**: 24-hour lookahead, guest checkout surge, VIP group arrivals.
- **`NEXT_7_DAYS`**: Weekly roster feasibility, rest break gaps, planned maintenance tickets.
- **`NEXT_14_DAYS`**: Fortnightly schedule stability, holiday comp-off impact.
- **`NEXT_30_DAYS`**: Monthly labor cost projections, seasonal occupancy ramp-ups.

### 3. Truth Invariants
- Scheduled employees are **never** displayed as physically present without verified clock-in evidence.
- Private medical or personal reasons for employee leave are strictly masked on operational department displays.
