# Phase 18: Hotel Admin App Center & Operator Guide
## Installation Governance, Scoped Consents & Instant Revocation

### 1. The Hotel App Center (`/dashboard/apps`)
Hotel administrators manage their application ecosystem through a dedicated interface:
- **Discover:** Browse reviewed apps compatible with their property types and enabled modules.
- **Installed Apps:** Review active integrations, granted scopes, property assignments, and health status.
- **Pending Approvals:** Review permission requests and scope expansions for pending upgrades.
- **Uninstall & Revoke:** One-click removal that revokes all access tokens, terminates webhook feeds, and closes extension surfaces.

### 2. Administrator Authorization Rules
- Only users with verified `HOTEL_OWNER`, `HOTEL_GENERAL_MANAGER`, or `IT_MANAGER` roles can initiate app installations.
- Applications requesting `FINANCIAL` or `GUEST_PII` data classes require explicit confirmation with second-factor authentication.
