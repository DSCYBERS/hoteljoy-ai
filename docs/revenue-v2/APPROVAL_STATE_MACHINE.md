# Revenue Command Center V2 — Approval State Machine & Governance

## 1. Overview
The Pricing Approval Engine enforces governance and regulatory compliance across all rate modifications. It implements the Four-Eyes principle, role-hierarchy gates, multi-stage transitions, and automatic timeout handling.

---

## 2. State Machine Diagram

```
                 +-------------------+
                 |       DRAFT       |
                 +-------------------+
                           |
                     (Submit for Review)
                           v
                 +-------------------+
                 |    VALIDATING     |
                 +-------------------+
                   |               |
             (Checks Pass)    (Policy Failed)
                   |               |
                   v               v
     +-------------------+   +-------------------+
     | READY_FOR_REVIEW  |   |     REJECTED      |
     +-------------------+   +-------------------+
               |
     (Send to Approvers)
               |
               v
     +-------------------+
+--->| PENDING_APPROVAL  |------+
|    +-------------------+      |
|              |                | (Timeout > 24h)
|      +-------+-------+        v
|      |               |  +-------------------+
|  (Approved)     (Rejected) EXPIRED          |
|      |               |  +-------------------+
|      v               v
|  [Check Dual?]  +-------------------+
|      |          |     REJECTED      |
|      +-(Requires 2nd)   +-------------------+
|      |
|      v (Fully Approved)
|  +-------------------+
|  |     APPROVED      |
|  +-------------------+
|          |
|      (Execute)
|          v
|  +-------------------+
|  |     EXECUTING     |
|  +-------------------+
|      |           |
|  (Success)    (Failure)
|      |           |
|      v           v
|  +--------+  +--------+
|  |EXECUTED|  | FAILED |
|  +--------+  +--------+
```

---

## 3. Governance Rules & Four-Eyes Principle

### 3.1 Prohibited Self-Approval
- An authenticated user who authored or initiated a proposal (`createdBy == reviewerId`) is **strictly barred** from approving their own proposal, regardless of their role rank.
- Even General Managers or Super Admins cannot self-approve their own drafted rate proposals.

### 3.2 Role Hierarchy Rank Thresholds
- **Rank 40 (Analyst)**: Can draft proposals, simulate what-if scenarios, and initiate review. Cannot approve.
- **Rank 60 (Revenue Manager)**: Can approve `LOW` and `MEDIUM` risk proposals.
- **Rank 80 (General Manager / Director of Revenue)**: Can approve `HIGH` risk proposals and provide first/second sign-off on `CRITICAL` proposals.
- **Rank 100 (Super Admin / VP of Asset Management)**: Final approval authority for any tier.

### 3.3 Dual-Approval Enforcement for High & Critical Risk
- Proposals classified as **HIGH Risk** require at least 1 approval from Rank $\ge 80$.
- Proposals classified as **CRITICAL Risk** (e.g. rate changes $> 30\%$, revenue impact $> \$10,000$, or modifying all channels for $> 14$ days) require **two distinct authorized approvals**:
  1. Primary Revenue Authority (Rank $\ge 80$)
  2. Financial or General Management Authority (Rank $\ge 80$, different user ID)

### 3.4 Proposal Expiration & Invalidation
- Proposals pending approval for more than **24 hours** transition automatically to `EXPIRED`.
- If underlying room rates or inventory change in the PMS while a proposal is pending review, the proposal is marked `SUPERSEDED` or fails optimistic concurrency validation on execution.
