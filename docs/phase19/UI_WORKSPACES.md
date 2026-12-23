# Phase 19: User Interface Command Centers & Workspaces
## Studio Canvas, Hotel Operations Center & Enterprise Control Tower

### 1. Three Core Command Centers

Phase 19 provides dedicated UI workspaces aligned to user roles:

1. **Agent Creator Studio & Workflow Builder** (`/ai/studio`):
   - Path: `src/routes/_authenticated/ai.studio.tsx`
   - Target User: Hotel systems architects, department heads, and verified developers.
   - Features:
     - Visual workflow graph canvas with drag-and-connect nodes.
     - System prompt and model parameter tuning (temperature, max tokens).
     - Tool capability inspector and scope assignment.
     - Live graph validation, compiler linting, and dry-run execution preview.

2. **Hotel Agent Management & Approvals Inbox** (`/dashboard/ai-agents`):
   - Path: `src/routes/_authenticated/dashboard.ai-agents.tsx`
   - Target User: General Managers, Housekeeping Supervisors, Front Desk Managers.
   - Features:
     - Real-time Human Approval Inbox displaying pending action proposals with payload digests.
     - Installed agent status, version controls, and property enablement toggles.
     - Automation schedules and upcoming cron executions.
     - Property-level health, tool denial alerts, and instant pause controls.

3. **Enterprise AI Control Tower & Kill Switches** (`/platform/ai/control`):
   - Path: `src/routes/_authenticated/platform.ai.control.tsx`
   - Target User: Chief Information Officer, Head of AI Security, Platform Operations.
   - Features:
     - Global agent registry and versioned catalog moderation.
     - Model provider latency and token budget consumption gauges.
     - Multi-tier emergency kill switch dashboard.
     - Adversarial red-team test harness execution and safety audit logs.
