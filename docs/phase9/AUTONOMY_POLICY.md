# Phase 9 — Autonomy Levels & Policy Enforcement
## Deterministic Server-Side Operational Governance

### 1. Autonomy Level Definitions

```mermaid
flowchart LR
    L0["Level 0: OBSERVE<br/>(Read-only telemetry)"] --> L1["Level 1: RECOMMEND<br/>(Advisory alerts)"]
    L1 --> L2["Level 2: DRAFT<br/>(Reviewable proposals)"]
    L2 --> L3["Level 3: BOUNDED EXECUTION<br/>(Low-risk auto tasks)"]
    L3 --> L4["Level 4: CONTROLLED<br/>(Human Authorization Gate)"]
```

- **Level 0 — OBSERVE:** Agent reads authorized operational state (room status, arrival roster, task queues). No outbound recommendations.
- **Level 1 — RECOMMEND:** Agent calculates forecasts, identifies bottlenecks, and surfaces informational alerts.
- **Level 2 — DRAFT:** Agent drafts reviewable work orders, room assignments, or proposed shift rosters. Does not apply changes.
- **Level 3 — POLICY-CONSTRAINED EXECUTION:** Agent autonomously executes explicitly whitelisted, low-risk internal operational tasks within bounded property-configured thresholds (e.g. assigning a clean inspected room to an arriving guest with identical room type; re-ordering cleaning priority of unassigned dirty rooms).
- **Level 4 — HIGH-RISK CONTROLLED:** Strict human-in-the-loop requirement. Any financial posting, room safety override, rate adjustment, booking cancellation, or staff access change mandates supervisor sign-off.

### 2. Hard Stop & Emergency Controls
- **Global Emergency Stop (`emergencyKillSwitch`):** Immediately blocks all Level 3 autonomous actions across all properties or a specific property.
- **Rollout Modes:** Per-property policy setting:
  - `DISABLED`
  - `READ_ONLY`
  - `SIMULATION`
  - `SHADOW`
  - `APPROVAL_REQUIRED` (Default for enterprise onboarding)
  - `POLICY_AUTOMATED`
