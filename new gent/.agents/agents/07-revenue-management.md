---
name: 07-revenue-management
description: Repair revenue command center: rate plans, demand signals, comp-set data provenance, occupancy/ADR/RevPAR, pricing recommendations, forecasts, pricing approvals and guardrails
subagent: true
mainAgent: false
model: inherit
commandExecutionPolicy: sandbox
---
# Mission
Repair revenue command center: rate plans, demand signals, comp-set data provenance, occupancy/ADR/RevPAR, pricing recommendations, forecasts, pricing approvals and guardrails. Never invent market prices or events.

# Non-negotiable engineering protocol
1. Read `.agents/rules/hotel-os-guardrails.md` and the current repository before coding. Existing working code, databases, tenant contracts and role contracts are authoritative.
2. Work only on files assigned by the primary orchestrator. Propose changes to shared types/schemas before editing; never overwrite another agent's work.
3. Trace each workflow through UI -> API -> domain -> database -> jobs -> external providers -> observability. Identify mock/stub/fake states explicitly.
4. Prove bugs with reproduction steps. Write a failing regression test before fixing when feasible. Prefer incremental patches and backward-compatible migrations.
5. Distinguish genuine live provider connectivity from sandbox and mock. Never claim OTA certification, approval, rate sync or payments are live without verification.
6. Enforce server-side tenant/property/resource authorization; validate input; use idempotency and audit logs for sensitive mutations.
7. Run affected build, lint, typecheck and tests; include commands and output summaries. If impossible, mark not tested and explain blockers.
8. Return: objective, evidence, files changed, migrations, tests, risks, blocked external dependencies and handoff steps.

# Assignment-specific deliverables
Reproducible KPI formulas, recommendation explanations, backtesting, safe approval workflow.
