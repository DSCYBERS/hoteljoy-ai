# AI Hotel OS — Pricing Approval & Governance Workflow
**Phase 3 — Operational Risk Controls, Governance Rules, and Atomic Execution**

---

## 1. Governance Principles
Dynamic pricing directly affects hotel profitability, cash flow, and market positioning. To prevent catastrophic algorithmic errors, rogue manual updates, or conflicting simultaneous rate pushes, the Revenue Command Center implements strict multi-tier governance:

1. **Separation of Concerns**: Generating a recommendation or simulation is strictly decoupled from authoring a proposal, which in turn is strictly decoupled from approving and executing a rate change.
2. **No Direct Unapproved Publishing**: Neither AI models, revenue algorithms, nor frontline analysts can publish rate modifications directly to connected OTAs without an approved proposal.
3. **Optimistic Version Locking**: Every proposal line records `target_rate_version`. If a room rate has changed in the PMS between proposal submission and approval, the approval is rejected with a `409 Conflict (Stale Version)` error.
4. **Self-Approval Prohibition**: The creator of a proposal cannot approve their own proposal, preventing unilateral rate changes without secondary operational review.
5. **Dual Approval Threshold**: Proposals exceeding $\pm 25\%$ price deviation or involving $>50$ room-nights require two independent approvals (`revenue_manager` + `hotel_owner` / `general_manager`).
6. **Proposal Expiration**: Submitted proposals have an expiration window (default 24 hours). Stale proposals expire automatically to avoid executing outdated market assumptions.

---

## 2. Proposal State Lifecycle

```mermaid
stateDiagram-v2
    [*] --> DRAFT : Creator drafts proposal
    DRAFT --> SUBMITTED : Submit for review (Frozen)
    DRAFT --> WITHDRAWN : Creator discards draft
    
    SUBMITTED --> UNDER_REVIEW : Assigned approver opens
    SUBMITTED --> EXPIRED : 24h expiration timeout
    
    UNDER_REVIEW --> APPROVED : Approver accepts
    UNDER_REVIEW --> REJECTED : Approver rejects (Reason required)
    UNDER_REVIEW --> CHANGES_REQUESTED : Returns to DRAFT with feedback
    
    APPROVED --> EXECUTING : Rate engine begins transaction
    EXECUTING --> APPLIED_TO_PMS : Rates saved to canonical table
    APPLIED_TO_PMS --> DISTRIBUTING : Outbox events queued for OTAs
    DISTRIBUTING --> ACKNOWLEDGED : Partners acknowledge ARI updates
    DISTRIBUTING --> FAILED : Partner error / quarantined
```

---

## 3. Transaction-Safe Rate Execution Protocol
When a proposal is approved, the **Safe Rate Execution Engine** executes the following atomic sequence:

```sql
BEGIN TRANSACTION;

-- 1. Lock proposal row
SELECT * FROM pricing_proposals WHERE id = $1 FOR UPDATE;

-- 2. Verify target rate version matches current PMS version
SELECT id, version, current_price FROM room_rates 
WHERE room_type_id = $line.room_type_id AND date = $line.date FOR UPDATE;

-- 3. If version mismatch -> ROLLBACK and set proposal status = 'STALE_CONFLICT';

-- 4. Apply approved rate change to canonical rates
UPDATE ota_rate_rules SET fixed_price = $line.proposed_rate, version = version + 1
WHERE room_type_id = $line.room_type_id AND start_date = $line.date;

-- 5. Insert atomic Outbox Event for Phase 2 distribution worker
INSERT INTO ota_sync_jobs (connection_id, kind, status, payload, run_after)
SELECT id, 'push_rates', 'queued', jsonb_build_object('proposal_id', $1), NOW()
FROM ota_connections WHERE status = 'connected';

-- 6. Insert audit log record
INSERT INTO audit_logs (action, entity_type, entity_id, actor_id, metadata)
VALUES ('pricing.proposal.applied', 'pricing_proposal', $1, $actor, $metadata);

COMMIT;
```

---

## 4. Rollback and Compensation
- If OTA delivery fails or is rejected with HTTP 400/422 by a partner:
  1. The affected channel's state is flagged as `FAILED_OR_QUARANTINED` in the Distribution Monitor.
  2. The PMS canonical rate remains intact.
  3. Staff receive an immediate alert in `/dashboard/revenue/distribution` with a one-click manual retry or rollback action.
