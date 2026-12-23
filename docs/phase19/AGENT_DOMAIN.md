# Phase 19: Agent Domain Ownership & Identity Model
## Classification, Scope Boundaries & Organizational Governance

### 1. Agent Classification Tiers

In AI Hotel OS, an agent is not an amorphous prompt. It is a governed software entity with an immutable publisher origin, organizational owner, and clear accountability:

1. **PLATFORM_MANAGED_AGENT**:
   - First-party, core system agents engineered and maintained by the HotelJoy team (e.g., Housekeeping Operations Assistant, Revenue Anomaly Sentinel).
   - Pre-installed or activated with default system trust.
2. **HOTEL_CREATED_AGENT**:
   - Built directly by hotel administrators or department managers using the No-Code Agent Studio.
   - Bound strictly to the creating tenant and authorized property scopes.
3. **HOTEL_GROUP_AGENT**:
   - Created at the multi-property enterprise headquarters (e.g., Regional VP of Operations) and selectively deployed to approved franchise or owned properties.
4. **THIRD_PARTY_MARKETPLACE_AGENT**:
   - Authored by approved commercial technology vendors via Phase 18 publisher registration.
   - Requires independent static security scanning, sandbox verification, and explicit hotel admin installation consent.
5. **INTERNAL_TEST_AGENT**:
   - Synthetic test harness agents executing in developer sandboxes with mock tenant fixtures.

---

### 2. Core Agent Identity Attributes

Every agent entity in the system maintains strict provenance:

```typescript
export interface AgentDefinition {
  agentId: string;
  publisherId: string;
  publisherClass: 'FIRST_PARTY' | 'HOTEL_OPERATOR' | 'ENTERPRISE_GROUP' | 'VERIFIED_DEVELOPER';
  tenantId: string; // 'system' for platform-wide or specific tenant UUID
  allowedPropertyIds: string[]; // ['*'] for all authorized tenant properties or explicit list
  displayName: string;
  description: string;
  department: 'FRONT_DESK' | 'HOUSEKEEPING' | 'MAINTENANCE' | 'REVENUE' | 'FINANCE' | 'GENERAL_OPS';
  riskTier: 'R0_READ_ONLY' | 'R1_PROPOSAL_ONLY' | 'R2_BOUNDED_ACTION' | 'R3_HIGH_IMPACT_APPROVAL' | 'R4_PROHIBITED';
  currentVersion: string;
  status: AgentLifecycleStatus;
  auditOwnerUserId: string;
  createdAt: string;
  updatedAt: string;
}
```

---

### 3. Agent Lifecycle State Machine

Agents transition through strict verification gates prior to executing against hotel data:

```
[ DRAFT ] ──► [ CONFIGURING ] ──► [ VALIDATING ] ──► [ SANDBOX_TESTING ]
                                                              │
                                                              ▼
[ ACTIVE ] ◄── [ APPROVED ] ◄── [ SECURITY_REVIEW ] ◄── [ EVALUATION_REQUIRED ]
    │                │
    ▼                ▼
[ PAUSED ]     [ SUSPENDED ] ──► [ DEPRECATED ] ──► [ RETIRED ]
```

- **DRAFT / CONFIGURING**: Being edited in Agent Studio. Cannot run or read live data.
- **VALIDATING**: Schema check, node reachability, cycle detection, tool compatibility check.
- **SANDBOX_TESTING**: Must execute against synthetic hotel test fixtures.
- **EVALUATION_REQUIRED**: Automated evaluation suite benchmarks task accuracy and prompt injection defense.
- **SECURITY_REVIEW**: Independent reviewer signs off on requested scopes and privacy terms.
- **APPROVED / PILOT**: Approved for single-property canary or read-only operational pilot.
- **ACTIVE**: In production execution within configured triggers and budgets.
- **PAUSED / SUSPENDED**: Instantly cut off by emergency kill switch or rate ceiling breach.
