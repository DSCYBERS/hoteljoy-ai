# Phase 9 V2 — API Contracts & Specifications
## REST & Server Function Interfaces for Cognitive Intelligence V2

### 1. Digital Twin & Replay Endpoints
- `GET /api/v2/properties/:id/twin/live` — Returns verified operational state and freshness.
- `GET /api/v2/properties/:id/twin/as-of?timestamp=...` — Historical state snapshot.
- `POST /api/v2/properties/:id/twin/reconcile` — Triggers reconciliation job against canonical tables.

### 2. Simulation Lab Endpoints
- `POST /api/v2/properties/:id/simulations/branch` — Creates and simulates counterfactual branches (A/B/C).
- `GET /api/v2/simulations/:id/comparison` — Compares projected metrics against baseline.

### 3. Constraint Optimization Endpoints
- `POST /api/v2/properties/:id/optimizer/housekeeping` — Solves staff scheduling under hard shift & break constraints.
- `POST /api/v2/properties/:id/optimizer/kitchen` — Analyzes KDS station bottlenecks and capacity.

### 4. Risk Radar & Proposals
- `GET /api/v2/properties/:id/risks/active` — Returns active operational risk radar signals.
- `POST /api/v2/properties/:id/proposals/submit` — Generates immutable proposal record.
- `POST /api/v2/proposals/:id/review` — Approves or rejects with two-person rule enforcement.
- `POST /api/v2/proposals/:id/execute` — Revalidates version and dispatches to canonical PMS service.

### 5. Multi-Property & Emergency
- `GET /api/v2/portfolio/comparisons` — Multi-property aggregated metrics with tenant isolation.
- `POST /api/v2/emergency-stop` — Scoped emergency halt across global, org, property, or agent level.
