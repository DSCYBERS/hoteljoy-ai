# Workforce & HCM API Contracts — Phase 13

### 1. Endpoints Overview
- **Employee Master & Lifecycle:**
  - `POST /api/v1/hr/employees`: Create employee master record and employment relationship.
  - `GET /api/v1/hr/employees/:id`: Retrieve employee record (field-level masked by role).
  - `POST /api/v1/hr/employees/:id/lifecycle`: Transition lifecycle state (`ONBOARDING`, `ACTIVE`, `OFFBOARDING`, `SEPARATED`).
  - `POST /api/v1/hr/employees/:id/assignments`: Assign property and department roles.

- **Scheduling & Roster Optimization:**
  - `POST /api/v1/workforce/rosters`: Create weekly roster draft.
  - `POST /api/v1/workforce/rosters/:id/optimize`: Run constraint-based shift optimization.
  - `POST /api/v1/workforce/rosters/:id/validate`: Check hard labor constraints and skills.
  - `POST /api/v1/workforce/rosters/:id/approve`: Manager approval of roster.
  - `POST /api/v1/workforce/rosters/:id/publish`: Publish schedule and alert staff.
  - `POST /api/v1/workforce/shift-swaps`: Propose and approve shift swaps.

- **Time & Attendance:**
  - `POST /api/v1/staff/attendance/events`: Ingest raw clock-in/out event.
  - `GET /api/v1/staff/timesheets`: Retrieve reconciled timesheet records.
  - `POST /api/v1/staff/timesheets/:id/corrections`: Submit timesheet correction request.
  - `POST /api/v1/workforce/timesheets/:id/approve-correction`: Approve timesheet correction.

- **Leave & Absence:**
  - `GET /api/v1/staff/leave/balances`: Retrieve current leave entitlements and balances.
  - `POST /api/v1/staff/leave/requests`: Submit leave request.
  - `POST /api/v1/workforce/leave-requests/:id/approve`: Approve leave request and update schedule blocks.

- **Payroll Preparation & Cost:**
  - `POST /api/v1/hr/payroll-batches`: Create payroll input batch for pay period.
  - `POST /api/v1/hr/payroll-batches/:id/validate`: Validate timesheets, regular/overtime hours, allowances.
  - `POST /api/v1/hr/payroll-batches/:id/approve`: HR and Payroll administrative approval.
  - `POST /api/v1/hr/payroll-batches/:id/export`: Export batch to external payroll clearinghouse adapter.
  - `GET /api/v1/workforce/labor-cost`: Compute scheduled vs actual labor cost and budget variance.

- **Skills, Incidents & Safety:**
  - `POST /api/v1/workforce/skills/certify`: Register and verify employee certification with expiry date.
  - `POST /api/v1/workforce/incidents`: Report workplace safety or confidential grievance incident.
