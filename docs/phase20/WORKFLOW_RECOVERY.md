# Phase 20: Global Hospitality Network Intelligence — Durable Workflow Orchestration & Distributed Recovery

### 1. Durable Workflow Execution States
```
DRAFT ──► VALIDATING ──► SIMULATING ──► REVIEW_PENDING ──►
APPROVAL_PENDING ──► APPROVED ──► EXECUTION_REQUESTED ──►
EXECUTING ──► PARTIALLY_COMPLETED ──► VERIFYING ──►
COMPLETED (or OUTCOME_UNKNOWN / RECONCILIATION_REQUIRED / FAILED / CANCELLED)
```

### 2. Distributed Outcome Reconciliation
- Every distributed step uses a unique idempotency key: `netCoord_{coordinationId}_{stepIndex}_{entityId}`.
- If network timeouts or worker crashes occur during execution:
  1. The workflow transitions to `OUTCOME_UNKNOWN`.
  2. The reconciliation engine probes the target canonical service using the idempotency key.
  3. If the external effect was completed, the workflow records the verified confirmation token.
  4. If the effect failed or was never received, compensation procedures or retry mechanisms are triggered.
  5. The system never blindly retries financial postings or reservation creations without verifying state.
