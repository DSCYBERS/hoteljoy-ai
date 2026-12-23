# Phase 19: Multi-Agent Orchestration & Delegation Perimeter
## Controlled Specialist Handoffs, Depth Limits & Privilege Reduction

### 1. Supervisor-Specialist Topology

Complex hotel workflows often require multi-agent cooperation:
```
                      ┌──────────────────────────────────────┐
                      │    Morning Operations Supervisor     │
                      └──────────────────┬───────────────────┘
                                         │
                 ┌───────────────────────┼───────────────────────┐
                 ▼                       ▼                       ▼
      ┌────────────────────┐   ┌────────────────────┐   ┌────────────────────┐
      │   Arrival Analyst  │   │ Housekeeping Analyst│   │Guest Service Lead │
      └────────────────────┘   └────────────────────┘   └────────────────────┘
```

The Supervisor delegates bounded questions (e.g. "Identify overdue VIP rooms for today") to specialist agents, aggregates findings, and synthesizes the final operational briefing.

---

### 2. Multi-Agent Delegation Rules & Invariants

1. **Non-Amplification of Privilege**:
   A delegated child agent cannot hold or invoke tools beyond the capabilities granted to the delegating parent agent:
   `EffectiveScopes(Child) = RequestedScopes(Child) ∩ ApprovedScopes(Parent)`
2. **Circular Delegation Prevention**:
   The runtime maintains an explicit call stack (`delegationChain: string[]`). If Agent A calls Agent B, Agent B is strictly prevented from re-delegating to Agent A.
3. **Maximum Delegation Depth**:
   Delegation depth is hard-capped at **2 levels** (`maxDepth = 2`). Deep recursive trees are rejected at compilation.
4. **Data Minimization Envelope**:
   Inter-agent messages pass only the minimal parameters needed for the task, not the parent's full conversational history.
5. **No Independent Grant Creation**:
   Child agents cannot generate OAuth clients, request new scopes, or install marketplace extensions.
