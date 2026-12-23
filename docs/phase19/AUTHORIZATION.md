# Phase 19: Server-Side Tool Authorization Gateway
## Parameter-Level Enforcement, Tenant Isolation & BOLA/BOPLA Defenses

### 1. Zero Trust Architecture for AI Invocations

In Phase 19, the language model is considered an **untrusted generator of parameters**. Prompts and model outputs carry zero innate authority.
Every tool call emitted by an agent is intercepted by the **Server-Side Tool Authorization Gateway** immediately before execution against canonical hotel services.

```
Model Emits: { toolId: "housekeeping.tasks.summary.read", params: { tenantId: "tenant_A", propertyId: "prop_B" } }
                                    │
                                    ▼
       ┌─────────────────────────────────────────────────────────┐
       │         SERVER-SIDE TOOL AUTHORIZATION GATEWAY          │
       ├─────────────────────────────────────────────────────────┤
       │ 1. Verify Agent Identity & Active Deployment Status     │
       │ 2. Tenant Context Check (BOLA Defense)                  │
       │ 3. Property Scope Authorization (BOPLA Defense)         │
       │ 4. Scoped Role RBAC & User Permission Verification      │
       │ 5. Tool Contract & Schema Compliance                    │
       │ 6. Risk Tier & Approval Verification Token              │
       │ 7. Run Budget & Rate Limit Quotas                       │
       └────────────────────────────┬────────────────────────────┘
                                    │
                     ┌──────────────┴──────────────┐
                     ▼                             ▼
              [ AUTHORIZED ]                 [ REJECTED ]
             Invoke Canonical             Halt & Record Audit
             Domain Service               Security Violation
```

---

### 2. Multi-Tenant Defense Matrix (BOLA & BOPLA)

1. **Broken Object-Level Authorization (BOLA)**:
   - An agent provisioned for Tenant Alpha (`tenant_alpha`) attempting to invoke a tool with `tenant_beta` parameters is immediately blocked.
   - The gateway enforces `caller.tenantId === request.tenantId`.
2. **Broken Object Property-Level Authorization (BOPLA)**:
   - An agent deployed to Property 1 (`prop_01`) attempting to read room statuses for Property 2 (`prop_02`) within the same hotel group is denied unless Property 2 is explicitly included in the agent's approved deployment manifest.
3. **Sensitive Field Suppression**:
   - Guest credit card numbers, staff salaries, and identity documents are scrubbed from tool output payloads before being returned to the LLM context window.
4. **No Privilege Amplification**:
   - A delegated child agent cannot execute tools beyond the intersection of its own manifest and its parent agent's grants.
