# Phase 22 — Hotel Development Architecture & Lifecycle State Machine

**Document ID:** `PHASE22-DOC-03`  

---

## 1. Complete Project Lifecycle State Machine

A hotel development, conversion, or major renovation progresses through 18 discrete, non-skippable lifecycle states:

```mermaid
stateDiagram-v2
    [*] --> DRAFT
    DRAFT --> INITIATION_REVIEW: Investment Linkage Verified
    INITIATION_REVIEW --> CHARTER_APPROVAL: Charter Signed by Sponsor
    CHARTER_APPROVAL --> BASELINE_PLANNING: Scope, Schedule & Budget Frozen
    BASELINE_PLANNING --> DESIGN_IN_PROGRESS: Design Disciplines Assigned
    DESIGN_IN_PROGRESS --> PROCUREMENT_IN_PROGRESS: Tenders Issued
    PROCUREMENT_IN_PROGRESS --> CONSTRUCTION_IN_PROGRESS: Contractors Mobilized
    CONSTRUCTION_IN_PROGRESS --> INSPECTION_IN_PROGRESS: Substantial Completion
    INSPECTION_IN_PROGRESS --> COMMISSIONING_IN_PROGRESS: Hold Points Cleared
    COMMISSIONING_IN_PROGRESS --> PREOPENING_PREPARATION: Systems Witnessed
    PREOPENING_PREPARATION --> READINESS_REVIEW: Department Drills Done
    READINESS_REVIEW --> SOFT_OPENING_ELIGIBLE: Partial Scope Verified
    SOFT_OPENING_ELIGIBLE --> SOFT_OPENING: Staff & Drills Authorized
    SOFT_OPENING --> OPENING_APPROVAL_PENDING: Final Inspection Passed
    OPENING_APPROVAL_PENDING --> OPENING_APPROVED: Statutory & Fiduciary Signoff
    OPENING_APPROVED --> OPERATIONS_HANDOVER: Asset & Room Handover Complete
    OPERATIONS_HANDOVER --> WARRANTY_DEFECT_PERIOD: 12-Month DLP Active
    WARRANTY_DEFECT_PERIOD --> CLOSED: Final Retentions Released
```

### Exceptional & Restrictive States:
- `BLOCKED`: Critical life-safety finding, stop-work order, or missing statutory permit halts progression.
- `SUSPENDED`: Insolvency, contract dispute, or owner-directed capital hold.
- `REQUIRES_REBASELINE`: Schedule or cost variance exceeds allowable threshold (> 15% delay or > 10% budget overrun).
- `RECONCILIATION_REQUIRED`: Physical asset inventory does not match canonical PMS room mapping.
- `CANCELLED`: Formal project termination prior to completion; records permanently retained.
