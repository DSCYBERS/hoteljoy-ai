# PHASE 13 V2 — ATTENDANCE INTEGRITY & DISPUTE CENTER
## Multi-Source Evidence, Clock Drift & Employee Correction Rights

### 1. Ingestion Sources & Provenance
Attendance events (`AttendanceEvent`) record physical presence evidence across authorized capture channels:
- `APPROVED_WEB_CLOCK`: Verified browser session with geofence coordinate matching and browser fingerprinting.
- `LOCAL_ATTENDANCE_TERMINAL`: On-premise hardware kiosk (NFC badge or terminal PIN).
- `EMPLOYEE_ATTESTATION`: Self-reported presence during network outages, requiring manager review.
- `AUTHORIZED_MANAGER_CORRECTION`: Supervised adjustment with documented business justification.
- `APPROVED_PROVIDER_IMPORT`: Integration with existing hardware biometric systems.

### 2. Time Dispute & Correction Workflow
```
[ Missed Clock-Out / Equipment Glitch ]
               |
               v
  [ Employee Submits Correction ]
  - Attested Start / End Time
  - Explanatory Reason & Supporting Witnesses
               |
               v
  [ Supervisor Evidence Review ]
  - Checks Keycard Door Access Logs (Phase 10 Edge Gateway)
  - Checks POS Transaction Times / Housekeeping Task Logs
               |
        +------+------+
        |             |
        v             v
  [ APPROVED ]   [ REJECTED ]
        |             |
        v             v
[ New Timesheet ] [ Dispute Case Escalation ]
[ Version Created ]
```

### 3. Core Invariants
- **Original Events are Immutable:** Raw punch events are **never** deleted, modified, or overwritten. Corrections produce versioned timesheet amendments linked to the original raw punches.
- **Deduplication Gate:** Successive punches within 3 minutes on the same terminal are treated as accidental duplicate taps.
