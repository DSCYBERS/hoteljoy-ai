# Phase 19: Workflow Compiler & Validation Engine
## Graph Static Analysis, Cycle Prevention & Immutable Execution Plans

### 1. Compiler Responsibilities

The Phase 19 Workflow Compiler transforms visual, editable workflow canvas graphs into immutable, type-safe execution plans. It performs comprehensive static verification before any workflow can be deployed or executed.

### 2. Validation Checks

1. **Unique Identifiers**: Every node and edge must have a unique, non-empty identifier.
2. **Cycle Prevention**: The execution path cannot contain cycles or infinite loops. Validated using Tarjan's strongly connected components algorithm.
3. **Reachable Completion**: Every non-terminal branch must terminate at an `END` or `ESCALATE_TO_HUMAN` node. Unreachable "dangling" nodes trigger compilation failure.
4. **Tool Contract Verification**: Every `READ_CANONICAL_DATA` and `EXECUTE_APPROVED_DOMAIN_ACTION` node must reference a registered tool in the Hotel Tool Registry with schema-compatible input/output bindings.
5. **Human Approval Enforcement**: If a workflow contains an `EXECUTE_APPROVED_DOMAIN_ACTION` node with a risk tier of `R2` or `R3`, it must be strictly preceded by a `WAIT_FOR_APPROVAL` checkpoint. Direct unsupervised execution is rejected.
6. **Fan-Out & Depth Bounds**: Maximum fan-out depth is capped at 5 parallel branches; maximum graph depth is 25 nodes to prevent runaway execution costs.
7. **Type-Safe Port Mapping**: Data flowing between nodes must conform to declared JSON schema contracts.

---

### 3. Compiler Output Artifact

```typescript
export interface CompiledWorkflowPlan {
  workflowPlanId: string;
  workflowVersion: string;
  sourceGraphHash: string;
  entryNodeId: string;
  nodes: Map<string, CompiledNode>;
  executionOrder: string[];
  requiredToolIds: string[];
  maxRiskTier: 'R0_READ_ONLY' | 'R1_PROPOSAL_ONLY' | 'R2_BOUNDED_ACTION' | 'R3_HIGH_IMPACT_APPROVAL';
  requiredApprovalCheckpoints: string[];
  estimatedCostMinorUnits: number;
  compiledAt: string;
}
```

Once compiled, this artifact is cryptographically hashed and persisted. The AI runtime executes this compiled plan directly; neither LLM outputs nor user edits can modify the plan during execution.
