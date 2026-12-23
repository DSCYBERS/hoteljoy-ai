---
name: ai-hotel-os-orchestrator
description: Multi-agent orchestration for AI Hotel OS. Resolves dynamic execution levels (light, standard, deep, critical), sequences the 15 specialized agents across canonical workflows (hotel operations, inventory/CRS, OTA connectivity, revenue management, market intelligence), enforces provider gating and acceptance criteria.
---

# AI Hotel OS Orchestrator Skill

Use this skill when auditing, repairing, building, or verifying capabilities across AI Hotel OS.

## Overview

The AI Hotel OS Orchestrator coordinates work across 15 specialized domain agents with dynamic risk-based execution levels:

| Level | Verification Depth | Test Scope | Release Gate | Rollback Plan | Human Approval |
|---|---|---|---|---|---|
| **light** | Level 1 | Targeted | No | No | No |
| **standard** | Level 2 | Module | No | No | No |
| **deep** | Level 3 | Cross-module | Yes | No | No |
| **critical** | Level 4 | End-to-end | Yes | Yes | Yes (for live external) |

## Workflows

1. **hotel-operation**: Property setup, reservations, check-in/out, housekeeping, folios.
2. **inventory**: CRS inventory ledger, availability, rate plans, oversell protection.
3. **ota-connectivity**: Channel manager, Booking.com, Expedia, Agoda, Airbnb, MMT, Trip.com, Google Hotels ARI sync.
4. **revenue**: Pricing engine, ADR/RevPAR formulas, demand forecasting, recommendation guardrails.
5. **market-intelligence**: Competitor pricing, event ingestion, source health diagnostics, provenance citations.

## Provider Connection Safety Invariants

Never assume an OTA or third-party channel is live without explicit verification:
- `mock`: Simulated only. External calls blocked.
- `sandbox`: Verified sandbox environment. Real-world changes blocked.
- `live`: `approved: true` required before any live ARI push or booking modification.

## Planning a Task

Run the orchestrator locally or through code:

```js
const { createPlugin } = require('./ai-hotel-os-plugin/src');
const hotelOS = createPlugin();
const plan = hotelOS.plan('Fix live OTA reservation sync with Expedia');
console.log(plan);
```

For each step in `plan.steps`, dispatch the assigned agent with its required outputs and verify against `plan.acceptance`.
