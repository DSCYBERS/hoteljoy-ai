# Phase 17: Hospitality Sales CRM & Opportunity Pipeline
## Stage State Machine, Buying Committee & Activity Provenance

### 1. Opportunity Lifecycle State Machine

```mermaid
stateDiagram-v2
    [*] --> NEW
    NEW --> QUALIFYING
    QUALIFYING --> QUALIFIED
    QUALIFIED --> DISCOVERY_SCHEDULED
    DISCOVERY_SCHEDULED --> DISCOVERY_COMPLETED
    DISCOVERY_COMPLETED --> DEMO_SCHEDULED
    DEMO_SCHEDULED --> DEMO_COMPLETED
    DEMO_COMPLETED --> SOLUTION_REVIEW
    SOLUTION_REVIEW --> PROPOSAL_DRAFT
    PROPOSAL_DRAFT --> PROPOSAL_SENT
    PROPOSAL_SENT --> NEGOTIATION
    NEGOTIATION --> LEGAL_REVIEW
    LEGAL_REVIEW --> CONTRACT_PENDING
    CONTRACT_PENDING --> CLOSED_WON
    CONTRACT_PENDING --> CLOSED_LOST
    NEGOTIATION --> CLOSED_LOST
    QUALIFYING --> NOT_A_FIT: Disqualified
```

### 2. State Transition Invariants
- **No Skipping Solution Review:** An opportunity cannot transition to `PROPOSAL_SENT` without a validated `SOLUTION_REVIEW` confirming product capabilities against hotel requirements.
- **Contract Execution Prerequisite:** An opportunity cannot transition to `CLOSED_WON` without verified contract execution (or legally verified wet signature).
- **Separation from Production:** `CLOSED_WON` records a commercial sale; it does NOT mean `HOTEL_LIVE`. Live production requires Phase 16 onboarding acceptance and Phase 15 release gate tokens.
- **Concurrent Modification Protection:** Opportunities utilize optimistic concurrency via version numbers. Conflicting stage updates are rejected.

### 3. Buying Committee & Roles
Each opportunity links to specific contacts with defined buying roles:
- `HOTEL_GENERAL_MANAGER`: Operational sponsor.
- `HOTEL_OWNER`: Asset authority / final capital approval.
- `OPERATIONS_DIRECTOR`: Housekeeping, front desk & F&B requirements evaluator.
- `REVENUE_MANAGER`: Pricing, ARI & OTA distribution evaluator.
- `IT_MANAGER`: Technical feasibility, networking & security evaluator.
- `CFO`: Commercial terms, ROI & payment authorization.
- `PROCUREMENT_MANAGER`: Vendor agreements & legal terms.
- `AUTHORIZED_SIGNATORY`: Corporate officer with legal power of attorney to sign.
- `IMPLEMENTATION_CONTACT`: Operational lead for onboarding and training.
