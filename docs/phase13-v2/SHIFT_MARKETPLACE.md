# PHASE 13 V2 — EMPLOYEE SHIFT MARKETPLACE
## Voluntary Shift Exchanges, Open Shift Bidding & State Transitions

### 1. Shift Swap State Machine
The Shift Marketplace enables voluntary peer swaps and open shift claiming under strict supervisory and policy oversight.

```mermaid
stateDiagram-v2
    [*] --> DRAFT
    DRAFT --> OPEN : Post Open Shift
    DRAFT --> PENDING_EMPLOYEE_ACCEPTANCE : Direct Peer Swap Offer
    OPEN --> PENDING_EMPLOYEE_ACCEPTANCE : Eligible Worker Bids
    PENDING_EMPLOYEE_ACCEPTANCE --> POLICY_VALIDATING : Peer Accepts Swap
    PENDING_EMPLOYEE_ACCEPTANCE --> WITHDRAWN : Initiator Cancels
    PENDING_EMPLOYEE_ACCEPTANCE --> EXPIRED : Shift Window Closes
    POLICY_VALIDATING --> PENDING_MANAGER_APPROVAL : Policy Checks PASS
    POLICY_VALIDATING --> REJECTED : Policy Checks FAIL (Rest / Hours)
    PENDING_MANAGER_APPROVAL --> APPROVED : Manager Approves
    PENDING_MANAGER_APPROVAL --> REJECTED : Manager Rejects
    APPROVED --> PUBLISHED : Roster Updated with New Version
    PUBLISHED --> [*]
```

### 2. Marketplace Invariants
- **No Direct Mutation on Accept:** Clicking "Accept" does **not** directly mutate the live roster. It triggers an automatic labor policy validation followed by manager authorization.
- **Skill & Rest Revalidation:** Swaps are rejected if the accepting peer lacks required task certifications or if the swap would violate minimum rest interval rules.
- **Audit Logging:** Every transition is recorded with timestamp, initiating user, accepting user, and approving manager.
