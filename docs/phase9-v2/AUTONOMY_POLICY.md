# Phase 9 V2 — Autonomy Control Plane & Risk Tiers
## Risk Classification, Two-Person Rule & Scoped Emergency Controls

### 1. Autonomy Modes & Risk Matrix
Autonomy modes operate per-property:
- `OBSERVE_ONLY` (Default)
- `RECOMMEND_ONLY`
- `DRAFT_ONLY`
- `APPROVAL_REQUIRED`
- `LIMITED_POLICY_EXECUTION`
- `DISABLED`

Action Risk Tiers:
- **`LOW`**: Informational alerts, draft work orders, shadow-mode comparisons.
- **`MEDIUM`**: Task priority reordering within on-duty shifts.
- **`HIGH`**: Staff schedule reassignments, maintenance work order dispatch. Mandates supervisor authorization.
- **`CRITICAL`**: Financial folio adjustments, refunds, rate changes, booking cancellations, room safety unblocking. Strictly forbidden without independent senior executive approval.

### 2. Two-Person Rule
An agent or user who initiates a proposal is strictly barred from approving it. Approval requires an independent authenticated user with `SUPERVISOR`, `MANAGER`, or `ADMIN` role.

### 3. Emergency Suspension Scopes
Emergency stop can be triggered across 5 distinct granularities:
- `GLOBAL` (Platform-wide)
- `ORGANIZATION` (Tenant hotel chain)
- `PROPERTY` (Individual hotel)
- `AGENT` (Specific agent, e.g. `RevenueCoordinationAgent`)
- `TOOL_CATEGORY` (Specific capability, e.g. `housekeeping:assign`)
