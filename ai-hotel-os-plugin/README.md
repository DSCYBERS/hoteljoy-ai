# AI Hotel OS Orchestrator Plugin

A modular multi-agent orchestration layer for AI Hotel OS.

## Dynamic execution levels

- `light`: UI fixes, isolated low-risk changes, targeted tests.
- `standard`: normal module work with module-level verification.
- `deep`: cross-module business logic, architecture, pricing and inventory changes.
- `critical`: production data, payments, tenancy, OTA live sync, reservation integrity and release changes.

Levels are automatically escalated by risk tags even when a lower level is requested.

## 15 agents

The plugin contains definitions for Repository Auditor, Systems Architect, PMS Operations, Inventory & CRS, OTA Channel Manager, Direct Booking, Revenue Management, Market Intelligence, Finance & Billing, AI Automation, Frontend Experience, Security & Tenancy, Quality Engineer, DevOps & Observability, and Integration & Release.

## Built-in workflows

1. Hotel operations
2. Inventory / CRS
3. OTA connectivity
4. Revenue management
5. Market intelligence

## Usage

```js
const { createPlugin } = require('./src');
const hotelOS = createPlugin();

console.log(hotelOS.plan('Fix live OTA reservation sync with Expedia'));
```

The request above will automatically resolve to the OTA workflow and escalate to `critical` because it involves live OTA synchronization.

## External-provider safety

Never label an OTA as live merely because UI or mock data exists. Provider state must be one of:

- `mock`
- `sandbox`
- `live` + `approved: true`

Only approved live integrations may execute live OTA mutations.

## Agent execution contract

Every agent should return a structured result:

```json
{
  "status": "complete|partial|blocked",
  "level": "light|standard|deep|critical",
  "findings": [],
  "changes": [],
  "tests": [],
  "risks": [],
  "blockers": [],
  "handoff": []
}
```

## Recommended integration

Wire `plan()` into your coding-agent runtime. For each returned step, invoke the named agent with the shared project-state snapshot, the task, its level policy, upstream artifacts, acceptance criteria and repository context.
