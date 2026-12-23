# Phase 19: State Recovery & Idempotency Governance
## Recovery from Worker Crashes, Lost Responses & Unknown Outcomes

### 1. The Two Generals Problem in Hotel Operations

When an agent requests a side effect (such as submitting a priority change to the canonical housekeeping service), three failure scenarios exist:
1. **Request Failed Before Receipt**: The service never received the command.
2. **Execution Succeeded but Response Lost**: The service completed the change, but the network connection severed before returning HTTP 200.
3. **Execution In-Flight / Timed Out**: The service is actively processing the transaction.

Blindly replaying the request produces duplicate task assignments or inconsistent priority queues.

---

### 2. Idempotency Keys & Outcome Reconciliation

1. **Deterministic Idempotency Key**:
   Every write action generates a cryptographically derived key:
   `idempotencyKey = SHA256(runId + stepIndex + actionType + targetResourceId)`
   Canonical hotel services reject duplicate requests bearing an identical key within a 24-hour window, returning the original response.

2. **Explicit `OUTCOME_UNKNOWN` Handling**:
   If a network socket drops during a write operation, the runtime transitions the step to `OUTCOME_UNKNOWN`.
   - The engine does NOT blindly retry.
   - A reconciliation probe queries the canonical domain service using the idempotency key and resource version.
   - If the side effect is confirmed, the step transitions to `COMPLETED`.
   - If unconfirmed after timeout, the run is flagged for human supervisor review.
