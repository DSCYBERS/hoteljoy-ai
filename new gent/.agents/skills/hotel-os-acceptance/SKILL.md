---
name: hotel-os-acceptance
description: Acceptance criteria and Definition of Done for Hotel OS workflows, verifying end-to-end trace from UI to DB transactions, status classification, and release gating.
---

# Hotel OS Definition of Done

Use for every completed workflow:

1. Reproduce original problem; capture baseline and confirm relevant existing functionality.
2. Follow UI -> API -> authorization -> domain logic -> DB transaction -> events/queue -> provider (if any) -> return-state -> logs.
3. Test success, validation error, unauthenticated, unauthorized tenant/property, provider outage, retry/duplicate, network timeout, concurrent writes and mobile rendering.
4. Provide evidence: path/commit references, commands run and test outputs, screenshots for UI, migration notes, external approval statuses.
5. Classify status as VERIFIED LIVE / VERIFIED SANDBOX / TESTED LOCAL / IMPLEMENTED UNVERIFIED / BLOCKED EXTERNAL / NOT IMPLEMENTED. Never conflate statuses.
6. Gate release on critical booking, inventory, tenant-isolation and payment test suites; require rollbacks and monitoring.
