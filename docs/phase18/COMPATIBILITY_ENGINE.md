# Phase 18: Hotel Compatibility Policy Engine
## Pre-Installation Evaluation & Prerequisite Resolution

### 1. Compatibility Evaluation Pipeline
Before allowing a hotel admin to initiate installation, the Compatibility Engine computes eligibility across 7 dimensions:
1. **Module Prerequisites:** Verifies that required core modules (e.g. `CORE_PMS`, `HOTEL_OPERATIONS`) are enabled on the tenant.
2. **Platform Version Match:** Verifies that the hotel's deployed AI Hotel OS release meets `supportedProductVersions`.
3. **Regional Deployment Support:** Confirms the publisher has declared compliance in the hotel's data jurisdiction (`US_EAST`, `EU_WEST`, `APAC_SOUTH`).
4. **Hardware Requirements:** Checks whether specific door lock or POS hardware gateways are provisioned.
5. **Phase 15 Release Gate:** Validates that underlying dependent platform capabilities carry active Phase 15 release tokens.
6. **Data Processing Agreement (DPA):** Confirms that publisher has accepted standard contractual clauses for external data transmission.
7. **App Status:** Confirms the version is `PUBLISHED` and not `SUSPENDED` or `DEPRECATED`.

### 2. Evaluation Status Codes
- `COMPATIBLE`: Ready for immediate installation.
- `COMPATIBLE_WITH_CONFIGURATION`: Compatible once required tenant settings or API credentials are provided.
- `APPROVAL_REQUIRED`: High-risk scopes (Financial / Guest PII) require dual-administrator sign-off.
- `PROVIDER_BLOCKED`: Missing external dependency (e.g. third-party hardware provider license).
- `INCOMPATIBLE`: Missing core platform module or unsupported geographic region.
- `INSUFFICIENT_INFORMATION`: Unverified property setup preventing automated calculation.
