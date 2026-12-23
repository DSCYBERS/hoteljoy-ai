# Phase 19: Workflow Domain-Specific Language (DSL)
## Typed Graph Specification, Node Typologies & Edge Contracts

### 1. Workflow Graph Model

Visual workflows created in the Agent Studio serialize into a deterministic, directed acyclic graph (DAG) structure. Every node has typed inputs, typed outputs, explicit tool bindings, and timeout policies.

```
[ TRIGGER_SCHEDULE ]
        │
        ▼
[ READ_CANONICAL_DATA (Housekeeping) ]
        │
        ▼
[ READ_CANONICAL_DATA (Staffing) ]
        │
        ▼
[ AI_ANALYZE (Synthesize Delays & Gaps) ]
        │
        ▼
   [ CONDITION (Has Priority Bottlenecks?) ]
       ├── Yes ──► [ CREATE_ACTION_PROPOSAL ] ──► [ WAIT_FOR_APPROVAL ] ──► [ EXECUTE_APPROVED_DOMAIN_ACTION ]
       └── No  ──► [ NOTIFY_AUTHORIZED_RECIPIENT ] ─────────────────────────► [ END ]
```

---

### 2. Supported Workflow Node Typologies

| Node Type | Purpose | Side-Effect Classification |
| :--- | :--- | :--- |
| `TRIGGER_EVENT` | Fired when a canonical domain event occurs (e.g. `room.status_changed`) | Pure Input |
| `TRIGGER_SCHEDULE` | Cron schedule executed in hotel-local timezone | Pure Input |
| `TRIGGER_MANUAL` | Run on-demand by authorized hotel staff | Pure Input |
| `READ_CANONICAL_DATA` | Queries verified hotel APIs for reservations, rooms, or tasks | Read-Only (R0) |
| `TRANSFORM_DETERMINISTIC` | Filter, sort, or map data using safe declarative expressions | Computation |
| `AI_ANALYZE` | LLM reasoning step; analyzes input and emits structured JSON output | Computation |
| `CONDITION` | Branching logic evaluating mathematical/boolean predicates | Flow Control |
| `PARALLEL_READ` | Concurrent retrieval of multiple operational domains | Flow Control |
| `JOIN` | Synchronizes parallel branches before subsequent step | Flow Control |
| `WAIT_FOR_APPROVAL` | Suspends execution until an authorized human signs off | Pause Point |
| `CREATE_ACTION_PROPOSAL` | Creates cryptographic snapshot of proposed business side effect | Proposal (R1) |
| `EXECUTE_APPROVED_DOMAIN_ACTION` | Submits approved proposal to canonical domain service | Bounded Write (R2/R3) |
| `NOTIFY_AUTHORIZED_RECIPIENT` | Dispatches push notification, SMS, or email briefing | Communication |
| `ESCALATE_TO_HUMAN` | Alerts management when AI detects an anomaly or error | Flow Control |
| `END` | Terminal state for successful workflow completion | Terminal |

---

### 3. Prohibited Node Capabilities

- **Arbitrary Code Execution**: No `eval()`, JavaScript `Function()`, Python scripts, or shell invocation nodes.
- **Unrestricted Database Writes**: No raw SQL insert/update/delete nodes.
- **Bypassed Approvals**: A write node cannot execute without referencing an approved proposal snapshot when risk tier > R0.
