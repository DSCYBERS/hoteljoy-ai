# PHASE 13 V2 — API CONTRACTS & SERVER FUNCTIONS
## Endpoints, Request Schemas & Standardized Responses

### 1. Key API Endpoints & Server Functions
```
EMPLOYMENT & TRUST GRAPH:
- GET  /api/v1/hr/employees/:id/relationships
- POST /api/v1/hr/employees/:id/relationships
- GET  /api/v1/hr/employees/:id/assignments

POLICY ENGINE:
- GET  /api/v1/workforce/policies
- POST /api/v1/workforce/policies/evaluate
- POST /api/v1/workforce/policies/:id/approve

DIGITAL TWIN & COVERAGE:
- GET  /api/v1/properties/:id/workforce/twin
- GET  /api/v1/properties/:id/workforce/coverage

OPTIMIZER 2.0:
- POST /api/v1/workforce/optimization-runs (Generates Plan A, B, C)
- GET  /api/v1/workforce/optimization-runs/:id
- POST /api/v1/workforce/rosters/:id/publish

SHIFT MARKETPLACE:
- GET  /api/v1/staff/open-shifts
- POST /api/v1/staff/shift-requests (Swap / Claim)
- POST /api/v1/workforce/shift-requests/:id/review

ATTENDANCE & DISPUTES:
- POST /api/v1/staff/attendance/punch
- POST /api/v1/staff/attendance/corrections
- GET  /api/v1/workforce/attendance/disputes

PAYROLL INTEGRITY:
- GET  /api/v1/hr/payroll/batches
- POST /api/v1/hr/payroll/batches/:id/validate
- POST /api/v1/hr/payroll/batches/:id/approve
- POST /api/v1/hr/payroll/batches/:id/export

CROSS-PROPERTY EXCHANGE:
- POST /api/v1/workforce/relief-requests
- POST /api/v1/workforce/relief-requests/:id/approve

TIPS & SERVICE CHARGES:
- POST /api/v1/finance/tip-pools/allocate
- GET  /api/v1/finance/tip-pools/:id/distribution

CONFIDENTIAL HR:
- POST /api/v1/staff/hr-cases
- GET  /api/v1/hr/cases
```
