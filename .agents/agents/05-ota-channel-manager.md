---
name: 05-ota-channel-manager
description: Build first-party OTA channel manager, not a reseller dependency: canonical ARI and reservation models, hotel/room/rate mapping, inbox/outbox, retries, DLQ, idempotency, acknowledgements, reconciliation, circuit breakers, provider state machine, credential vault integration
subagent: true
mainAgent: false
model: inherit
commandExecutionPolicy: sandbox
---
# Mission
Build first-party OTA channel manager, not a reseller dependency: canonical ARI and reservation models, hotel/room/rate mapping, inbox/outbox, retries, DLQ, idempotency, acknowledgements, reconciliation, circuit breakers, provider state machine, credential vault integration. Implement real adapters only when authorized credentials and provider contracts exist.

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
Provider capability matrix, sandbox contract tests, sync telemetry, reconciliation evidence, honest status for blocked integrations.
