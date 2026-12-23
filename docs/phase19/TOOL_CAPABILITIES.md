# Phase 19: Typed Hotel Tool Registry
## Explicit Capability Declarations, Risk Tiers & Canonical Domain Bindings

### 1. Tool Contract Specification

Every tool accessible to an AI agent must be pre-registered in the **Hotel Tool Registry**. Generic tools (such as arbitrary SQL queries or unrestricted shell execution) are fundamentally prohibited.

```typescript
export interface HotelToolContract {
  toolId: string;
  toolVersion: string;
  domainOwner: 'PMS' | 'HOUSEKEEPING' | 'MAINTENANCE' | 'FRONT_DESK' | 'WORKFORCE' | 'FINANCE' | 'REVENUE';
  displayName: string;
  description: string;
  riskTier: 'R0_READ_ONLY' | 'R1_PROPOSAL_ONLY' | 'R2_BOUNDED_ACTION' | 'R3_HIGH_IMPACT_APPROVAL' | 'R4_PROHIBITED';
  allowedRoles: string[];
  requiredScopes: string[];
  inputSchema: Record<string, any>;
  outputSchema: Record<string, any>;
  permittedDataClasses: ('PUBLIC' | 'OPERATIONAL' | 'GUEST_PII' | 'FINANCIAL' | 'STAFF_HR')[];
  regionalRestrictions?: string[];
  approvalPolicy: 'NONE' | 'PROPOSAL_REQUIRED' | 'DUAL_ADMIN_REQUIRED';
  idempotencyPolicy: 'PURE_READ' | 'IDEMPOTENT_KEY_REQUIRED';
  timeoutMs: number;
  rateLimitPerMinute: number;
}
```

---

### 2. Standard Hotel Tool Catalog

#### Read-Only Tools (R0):
- `housekeeping.tasks.summary.read`: Retrieves counts of dirty, cleaned, inspected rooms and turnaround times.
- `workforce.coverage.summary.read`: Retrieves count of on-shift room attendants and supervisors.
- `reservations.arrivals_departures.read`: Aggregates scheduled check-ins and check-outs for a business date.
- `maintenance.open_tickets.read`: Lists active room maintenance work orders with priority and age.
- `finance.reconciliation_status.read`: Reports ledger balancing status without exporting individual accounting lines.

#### Proposal Tools (R1):
- `housekeeping.task_priority.propose`: Proposes re-ordering housekeeping tasks based on VIP arrival ETA.
- `maintenance.work_order_escalation.propose`: Suggests escalating priority on unresolved HVAC or plumbing tickets.
- `guest_service.amenity_followup.propose`: Drafts personalized welcome gift request for VIP guests.

#### Approval-Bound Action Execution Tools (R2/R3):
- `housekeeping.task.update_priority`: Updates room cleaning priority after human supervisor approval.
- `maintenance.work_order.assign`: Dispatches work order to specific technician after engineering lead signs off.
- `guest_service.ticket.resolve`: Closes resolved guest complaint ticket.

#### Strictly Prohibited Generic Tools (R4):
- `ota.ari.publish`: BLOCKED (reserved exclusively for Phase 2 Channel Manager).
- `payments.refund.execute`: BLOCKED (requires Phase 11 finance workflow).
- `workforce.wage.update`: BLOCKED (staff compensation modification is strictly human HR).
- `hardware.door.unlock`: BLOCKED (physical security life-safety constraint).
