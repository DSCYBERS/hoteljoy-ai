# Parallel orchestration and dependency graph

**Phase A — inspect only:** 01 Repository Auditor, 12 Security/Tenancy and 13 Quality Engineer inspect in parallel; 14 DevOps checks run viability. Orchestrator reconciles one baseline with reproducible commands.

**Phase B — lock contracts:** 02 Systems Architect + 04 Inventory/CRS agree authoritative canonical inventory, reservation, tenant scope, tax and event schema. Freeze shared interfaces or use RFC/ADR. Do not branch-edit Prisma schema in parallel.

**Phase C — bounded implementations:** 03 PMS, 05 OTA, 06 Direct Booking, 07 RMS, 08 Market Intel, 09 Finance, 10 AI and 11 Frontend work against agreed contracts, ideally in isolated Git worktrees. OTA connects only after 04; finance reconciles against booking contracts. Assign explicit file ownership.

**Phase D — independent verify:** 13 QA runs E2E + concurrency + tenant crossing + provider outage; 12 security retests; 14 CI/observability confirms. Failed tests return to owning agents.

**Phase E — controlled integrate/release:** 15 Integration Lead merges one contract/migration at a time, validates staging, publishes exact status and blocked third-party dependencies. Require human approval for production writes.

Priority P0: boot/build, login/RBAC, property isolation, inventory, direct booking, PMS operational lifecycle, critical OTA reservation sync, event-data diagnostics. P1: revenue, finance, OTA ARI sync, responsive workflows. P2: predictions, AI automations, extensive visualization.

Do not launch all 15 code-writing agents into the same working tree simultaneously. Assign distinct ownership and integration gates.
