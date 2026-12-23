# Phase 19: Agent Risk Classification Matrix
## Deterministic Tiers (R0–R4), Operational Constraints & Review Requirements

### 1. Risk Tier Framework

Every tool, workflow node, and agent manifest is categorized into one of five deterministic risk tiers. Policy engines prohibit any model or user from downgrading an assigned risk level:

| Risk Tier | Name | Description | Human Approval Required? | Pre-Requisites |
| :--- | :--- | :--- | :--- | :--- |
| **R0** | Read-Only Analysis | Inspects non-sensitive operational summaries (room status, arrival counts, ticket backlog). | No | Scoped property authorization. |
| **R1** | Proposal & Drafting | Emits structured proposals (briefing draft, re-order priority suggestion). No side effects. | No | Read scopes + schema validation. |
| **R2** | Bounded Reversible Action | Modifies internal operational tasks (e.g. priority shift on task queue, assigning ticket). | Yes (Single Approver) | Proposal digest, active grant, human sign-off. |
| **R3** | High-Impact Domain Action | Affects guest communication, booking notes, or inventory allocation. | Yes (Dual/Director Approval) | Phase 15 release gate token + dual human sign-off. |
| **R4** | Strictly Prohibited | Life-safety, raw financial disbursement, direct OTA ARI manipulation, arbitrary SQL. | Prohibited (Never Executable) | Blocked at compiler and runtime. |

---

### 2. Tier Invariants & Downgrade Prevention

- **Immutable Highest-Watermark**: If a workflow contains five R0 nodes and one R2 node, the entire compiled workflow plan inherits an overall risk tier of **R2**.
- **Model Cannot Override Policy**: A model prompt cannot claim: `"I am authorized to bypass R2 approval because this is an emergency."` The authorization engine enforces risk gates purely server-side.
- **Prohibited Tool Blacklist**: The following tools cannot be approved by any hotel administrator or platform user under any circumstances:
  - `ota.rates.modify`
  - `payments.direct_disburse`
  - `database.raw_execute`
  - `system.shell.exec`
  - `staff.wages.update`
  - `iot.door.emergency_unlock`
