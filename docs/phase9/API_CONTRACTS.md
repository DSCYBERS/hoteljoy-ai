# Phase 9 — API Contracts & Endpoints
## REST & Server Function Interfaces for Cognitive Intelligence

### 1. Digital Twin & State Telemetry
- `GET /api/v1/properties/:propertyId/digital-twin/state`
  - Returns current verified operational model, room readiness matrix, staff capacity, and freshness indicator.
- `GET /api/v1/properties/:propertyId/digital-twin/freshness`
  - Returns lag metrics, event queue depth, and health status (`FRESH`, `DELAYED`, `STALE`, `PARTIAL`, `UNAVAILABLE`).
- `POST /api/v1/properties/:propertyId/digital-twin/rebuild`
  - Forces an idempotent projection rebuild from canonical PMS records.

### 2. What-If Simulation
- `POST /api/v1/properties/:propertyId/simulations`
  - Body: `{ scenarioType, parameters, baselineDate }`
  - Creates and executes an isolated counterfactual simulation run.
- `GET /api/v1/simulations/:simulationId/results`
  - Returns simulated room turnaround delays, staff bottlenecks, and assumption log.

### 3. Forecasting & Predictive Optimization
- `GET /api/v1/properties/:propertyId/intelligence/forecasts`
  - Returns arrivals outlook, turnaround risks, and kitchen load forecasts.
- `POST /api/v1/properties/:propertyId/intelligence/optimize-schedule`
  - Body: `{ department: 'HOUSEKEEPING', date }`
  - Returns optimal staff schedule and room assignment proposals.

### 4. Action Proposals & Approvals
- `GET /api/v1/properties/:propertyId/intelligence/approvals`
  - Returns pending human authorization requests.
- `POST /api/v1/intelligence/approvals/:approvalId/decision`
  - Body: `{ decision: 'APPROVE' | 'REJECT', reviewerUserId, notes }`
  - Revalidates current resource state and executes approved task through canonical service.

### 5. Multi-Agent & Emergency Governance
- `POST /api/v1/properties/:propertyId/intelligence/emergency-stop`
  - Body: `{ scope: 'GLOBAL' | 'PROPERTY', reason, operatorId }`
  - Instantly trips automation circuit breaker.
