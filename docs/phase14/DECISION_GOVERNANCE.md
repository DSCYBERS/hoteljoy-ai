# PHASE 14 — ENTERPRISE DECISION GOVERNANCE
## Proposal Lifecycles, Human Approvals & Initiative Tracking

### 1. Decision State Machine
Executive business initiatives (e.g. capital renovations, HVAC retrofits, restaurant menu redesign) follow an audited state machine:

```mermaid
stateDiagram-v2
    [*] --> DRAFT
    DRAFT --> EVIDENCE_COLLECTION : Attach KPI Baselines
    EVIDENCE_COLLECTION --> SCENARIO_EVALUATION : Run Sandboxed Simulation
    SCENARIO_EVALUATION --> PENDING_REVIEW : Assign Reviewers
    PENDING_REVIEW --> PENDING_APPROVAL : Review Complete
    PENDING_APPROVAL --> APPROVED : Executive Sign-off
    PENDING_APPROVAL --> REJECTED : Executive Decline
    APPROVED --> IMPLEMENTATION_IN_PROGRESS : Create Initiatives
    IMPLEMENTATION_IN_PROGRESS --> IMPLEMENTED : Milestones Completed
    IMPLEMENTED --> OUTCOME_REVIEW : Compare Actual vs Target
    OUTCOME_REVIEW --> CLOSED : Final Audit Verified
    CLOSED --> [*]
```

### 2. Decision Invariants
- **Immutable Approved Versions:** Once a proposal is approved by an executive, its terms, financial assumptions, and targets cannot be edited in-place. Changes require a new version and re-approval.
- **Approval $\neq$ Automatic Operational Write:** An approved decision does not directly write to general ledgers or modify published shift rosters; execution is dispatched to the owning subsystem with human oversight.
