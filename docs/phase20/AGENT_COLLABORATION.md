# Phase 20: Global Hospitality Network Intelligence — Multi-Property AI Council & Agent Collaboration

### 1. The Multi-Property AI Council
The **Group AI Council** coordinates specialized autonomous agents operating under the Phase 19 runtime with bounded, least-privilege tool contracts:

```
                            ┌──────────────────────────────┐
                            │  NETWORK SUPERVISOR AGENT    │
                            │ (Orchestrator & Synthesizer) │
                            └──────────────┬───────────────┘
                                           │
         ┌─────────────────────────────────┼─────────────────────────────────┐
         ▼                                 ▼                                 ▼
┌──────────────────┐             ┌──────────────────┐             ┌──────────────────┐
│GroupPerformance  │             │RevenueRisk       │             │WorkforceCoverage │
│Analyst           │             │Analyst           │             │Analyst           │
└────────┬─────────┘             └────────┬─────────┘             └────────┬─────────┘
         │                                │                                │
         └────────────────────────────────┼────────────────────────────────┘
                                          │ Scoped Delegation (Max Depth 2)
                                          ▼
                         ┌──────────────────────────────────┐
                         │   PROPERTY-LEVEL LOCAL AGENTS    │
                         │ Hotel A Agent · Hotel B Agent    │
                         │ (Read only their own property)   │
                         └──────────────────────────────────┘
```

### 2. Specialist Agent Roles
1. `GroupPerformanceAnalyst`: Synthesizes portfolio KPIs, RevPAR trends, and operational efficiency.
2. `RegionalOperationsAnalyst`: Analyzes regional cluster maintenance backlogs, room turns, and vendor delays.
3. `RevenueRiskAnalyst`: Evaluates booking pace against budget (internal own-group data only).
4. `WorkforceCoverageAnalyst`: Identifies staffing deficits and evaluates cross-property loan viability.
5. `AssetAvailabilityAnalyst`: Tracks high-value equipment utilization and preventive maintenance schedules.
6. `GuestDisruptionAnalyst`: Detects property incidents (water/power) and structures re-accommodation options.
7. `EnergyEfficiencyAnalyst`: Benchmarks HVAC/power telemetry across identical climate zones.
8. `ProcurementOpportunityAnalyst`: Evaluates bulk order consolidation across cluster properties.
9. `NetworkRiskAnalyst`: Correlates external vendor outages (PMS, OTA, payments) affecting multiple hotels.
10. `ScenarioEvaluationAgent`: Validates constraint satisfaction and tradeoff scores in simulation runs.

### 3. Agent Delegation Invariants
- **Delegation Depth Limit**: Max depth $\le 2$ (`Supervisor -> Specialist -> Local Property Agent`).
- **Privilege Non-Amplification**: A sub-agent cannot receive permissions greater than the delegating parent agent.
- **Zero Raw SQL / Shell**: Agents only call typed, audited tools via the Phase 19 Tool Authorization Gateway.
- **No Self-Approval**: Agents can formulate proposals (R1), but execution of actions (R2/R3) requires human signatures.
