# Phase 19: Human Approval Center & Snapshot Binding
## Cryptographic Proposal Hashes, Resource Re-Validation & Expiration Lifecycles

### 1. The Core Approval Problem in Agentic AI

In autonomous agent systems, a standard "approval button" is vulnerable to serious timing attacks and drift:
- An agent proposes moving Room 101 to High Priority when Room 101 is "Dirty".
- The human manager approves 45 minutes later.
- In the meantime, the room was already cleaned and inspected, or reassigned.
Executing the original approval on a modified resource produces state corruption.

---

### 2. Cryptographic Proposal Snapshot Binding

To eliminate drift and tampering, Phase 19 binds every approval request to:
1. **Exact Proposal Payload Hash**: `SHA256(canonicalJson(proposedActionPayload))`
2. **Resource Snapshot Version**: Current version or `updatedAt` timestamp of the target domain entity.
3. **Time-to-Live (TTL)**: Strict expiration (default: 60 minutes).
4. **Authorized Approver Role**: Only authorized personnel (e.g. `HOTEL_GENERAL_MANAGER`, `HOUSEKEEPING_SUPERVISOR`) can approve.

```typescript
export interface ActionProposal {
  proposalId: string;
  runId: string;
  agentId: string;
  agentVersion: string;
  tenantId: string;
  propertyId: string;
  actionType: string;
  targetResourceId: string;
  expectedResourceVersion: string;
  proposedPayload: Record<string, any>;
  payloadDigest: string; // SHA-256 of proposedPayload
  riskTier: 'R2_BOUNDED_ACTION' | 'R3_HIGH_IMPACT_APPROVAL';
  status: 'PENDING' | 'APPROVED' | 'REJECTED' | 'EXPIRED' | 'EXECUTED_VERIFIED';
  expiresAt: string;
  approvedByUserId?: string;
  approvedAt?: string;
  executionOutcome?: Record<string, any>;
}
```

---

### 3. Pre-Execution Re-Validation Invariant

When the manager clicks "Approve" and the runtime attempts execution:
1. **Re-check Approver Authorization**: Verify user has active management rights on the target property.
2. **Re-check Expiration**: If `currentTime > expiresAt`, reject as `EXPIRED`.
3. **Re-check Digest**: Verify payload has not been tampered with or altered in transit.
4. **Re-check Target Resource Version**: Query canonical service for current state. If `currentResourceVersion !== expectedResourceVersion`, execution is aborted with `RESOURCE_STATE_CHANGED`.
5. **Independent Execution Evidence**: The action executes via the canonical domain service, and verified completion evidence is persisted in the immutable audit log.
