# Phase 9 — Multi-Agent System Architecture
## Coordinated Specialist Agents with Typed Tool Gateways

### 1. Specialized Agent Roster
The Phase 9 multi-agent collective comprises 10 dedicated operational specialists:

| Agent Name | Primary Responsibility | Allowed Tool Scopes | Autonomy Tier |
| :--- | :--- | :--- | :---: |
| **`HotelOperationsSupervisor`** | Master operational synthesis and cross-department alerts | `twin:read`, `incident:flag`, `task:prioritize` | Level 1-2 |
| **`DigitalTwinAnalyst`** | State reconciliation, event lag detection, projection verification | `twin:read`, `twin:reconcile`, `health:query` | Level 1 |
| **`DemandForecastAgent`** | Workload and arrival curve estimation | `forecast:generate`, `history:read` | Level 1 |
| **`HousekeepingPlanner`** | Room cleaning assignment and turnaround optimization | `housekeeping:suggest_schedule`, `housekeeping:assign` | Level 2-3 |
| **`FrontDeskCoordinator`** | Check-in prioritization, room assignment recommendations | `frontdesk:suggest_assignment`, `room:recommend_move` | Level 1-2 |
| **`MaintenanceAnalyst`** | Asset failure prediction, work order prioritization | `maintenance:suggest_order`, `equipment:inspect_plan` | Level 2 |
| **`GuestExperienceAnalyst`** | SLA tracking, complaint escalation, draft staff responses | `guest_request:triage`, `guest_request:draft_reply` | Level 1-2 |
| **`KitchenOperationsAnalyst`** | KDS queue forecasting, station load balancing | `kitchen:forecast_load`, `station:suggest_balance` | Level 1 |
| **`ResourceOptimizationAgent`** | Constrained multi-department staffing and break scheduling | `optimizer:solve_schedule`, `capacity:evaluate` | Level 1-2 |
| **`RevenueCoordinationAgent`** | Bridging occupancy forecast with Phase 3 pricing proposal drafts | `revenue:propose_rate_draft` (Never publishes live) | Level 2 |

### 2. Guardrails & Delegation Restrictions
- **No Unrestricted Access:** Agents have no access to arbitrary SQL execution, shell processes, raw filesystems, or direct database mutation.
- **Typed Tool Gateway:** All operations are dispatched through strictly typed, server-validated tool handlers.
- **Non-Escalating Delegation:** When an agent delegates a subtask to another agent, permissions are strictly intersected—delegation can never widen an agent's granted scope.
- **Execution Budgets:** Max step limits (e.g. 5 steps) and execution timeouts (e.g. 20s) prevent runaway recursive agent loops.
