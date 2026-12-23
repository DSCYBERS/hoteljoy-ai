# Time & Attendance Engine & Provenance Integrity — Phase 13

### 1. Ingestion & Event Lifecycle
Attendance events (clock-in, break start, break end, clock-out) are captured from authorized endpoints:
- Staff Mobile Super App (authenticated session, optional site geofence verification)
- Hardware Attendance Terminals (kiosk PIN, NFC badge scan)
- Manual Supervisor Attestation

States:
`RECEIVED` -> `VALIDATING` -> `VERIFIED` -> `DISPUTED` -> `CORRECTION_REQUESTED` -> `CORRECTED` -> `APPROVED` -> `REJECTED`.

### 2. Immutability of Raw Clock Records
- The raw attendance event record is **never** updated or overwritten.
- Missed punches, early clock-outs, or clock errors are handled via `TimesheetCorrection` records.
- Every correction records: original event reference, requested timestamps, explanation, requesting employee, reviewing manager, approval timestamp, and audited provenance.
- Disputed timesheets remain flagged until resolved by mutual agreement or HR intervention.
