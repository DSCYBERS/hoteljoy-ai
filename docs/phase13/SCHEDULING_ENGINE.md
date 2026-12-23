# Shift Scheduling Engine & Roster Management — Phase 13

### 1. Roster State Machine & Versioning
Rosters represent planned team deployments for a property and department across a scheduled period (typically weekly):

```
[DRAFT]
   |
   v
[VALIDATING]
   |
   +---> Violations Found ---> [CONFLICTED] (Manager addresses hard constraints)
   |
   v
[PENDING_APPROVAL]
   |
   v
[APPROVED]
   |
   v
[PUBLISHED] <======================> [AMENDED] (Versioned change records)
   |
   v
[CANCELLED] / [ARCHIVED]
```

### 2. Shift Templates & Overnight Shift Correctness
- Shift templates capture standard operating hours (e.g. `MORNING_07_15`, `EVENING_15_23`, `NIGHT_23_07`).
- Overnight shifts crossing midnight are modeled with explicit UTC start/end timestamps and assigned to the business date on which the shift commenced.
- Changes made after publication generate immutable, versioned amendments (`RosterVersion`) and push change notifications to affected employees.
