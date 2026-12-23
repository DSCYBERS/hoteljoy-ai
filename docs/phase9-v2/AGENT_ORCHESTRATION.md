# Phase 9 V2 — Multi-Agent Coordinator & Typed Tool Gateway
## 11-Agent Collective, Tool Allowlisting & Non-Escalating Delegation

### 1. Specialized Agent Roster
1. **`HotelCognitiveSupervisor`**: Master cognitive coordinator, synthesizes cross-departmental telemetry.
2. **`DigitalTwinAnalyst`**: Monitors event lag, checks projection drift, requests reconciliation.
3. **`HousekeepingPlanner`**: Optimizes room turnover schedules and cleaner assignments.
4. **`FrontDeskCoordinator`**: Balances check-in queues, suggests room pre-assignments.
5. **`MaintenanceIntelligenceAgent`**: Analyzes asset failure histories, drafts inspection orders.
6. **`KitchenOperationsAgent`**: Forecasts KDS ticket queues, recommends station balancing.
7. **`GuestExperienceAgent`**: Monitors service SLA breaches, drafts staff recovery replies.
8. **`RevenueCoordinationAgent`**: Prepares Phase 3 rate proposal drafts (Never publishes live).
9. **`PortfolioIntelligenceAgent`**: Analyzes multi-property cross-fleet operational performance.
10. **`SimulationEvaluationAgent`**: Evaluates counterfactual scenario branches against historical baselines.
11. **`OperationalRiskAgent`**: Detects anomaly spikes, safety breaches, and capacity collisions.

### 2. Security Invariants
- Direct shell, raw filesystem, database SQL, or network socket access is strictly denied.
- Tool invocation requires server-side permission validation.
- Subagent delegation enforces strict intersection of permissions ($P_{sub} \subseteq P_{parent}$).
