# Phase 19: Durable Workflow Runtime Engine
## Checkpointed Execution, Resumption Semantics & Timeout Handling

### 1. Durable Run Lifecycle

Agent workflows are long-lived distributed processes that may pause for model generation, batch tool queries, external webhooks, or human approval.
The Phase 19 Durable Runtime Engine tracks every transition and persists state checkpoints:

```
[ QUEUED ] ──► [ STARTING ] ──► [ RUNNING ] ──► [ WAITING_FOR_TOOL ]
                                      │                    │
                                      ▼                    ▼
[ COMPLETED ] ◄── [ VERIFYING ] ◄─── ( Next Node ) ◄─── [ Tool Success ]
        ▲
        │
[ RECONCILED ] ◄── [ WAITING_FOR_APPROVAL ] ──► [ Human Approves ]
        │
[ OUTCOME_UNKNOWN ] ──► [ Manual Review / Recovery ]
```

---

### 2. State Checkpointing & Immutability

At every graph node boundary, the engine persists an immutable checkpoint:
- `runId`: Unique workflow execution identifier.
- `stepIndex`: Sequential execution step counter.
- `currentNodeId`: Node currently executing.
- `nodeInputs`: Immutable JSON snapshot of inputs to the step.
- `nodeOutputs`: Immutable JSON snapshot of step output.
- `executedToolCalls`: List of tool invocation IDs and server responses.
- `tokenUsage`: Cumulative input/output tokens consumed.
- `checkpointHash`: Cryptographic checksum ensuring state tampering cannot occur.

If an execution worker crashes, restarts, or times out during LLM analysis, the runtime resumes execution from the **latest verified checkpoint** rather than re-running already completed external side effects.
