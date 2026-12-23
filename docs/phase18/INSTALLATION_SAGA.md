# Phase 18: App Installation & Consent SAGA
## 17-State Idempotent Distributed Orchestration

### 1. Installation SAGA State Machine
```mermaid
stateDiagram-v2
    [*] --> REQUESTED
    REQUESTED --> ELIGIBILITY_REVIEW
    ELIGIBILITY_REVIEW --> PERMISSIONS_REVIEW
    PERMISSIONS_REVIEW --> CUSTOMER_APPROVAL_REQUIRED
    CUSTOMER_APPROVAL_REQUIRED --> APPROVED
    APPROVED --> INSTALLING
    INSTALLING --> OAUTH_AUTHORIZATION_REQUIRED
    OAUTH_AUTHORIZATION_REQUIRED --> CONFIGURATION_REQUIRED
    CONFIGURATION_REQUIRED --> CONNECTION_TESTING
    CONNECTION_TESTING --> ACTIVE
    ACTIVE --> DEGRADED: Health Check Fail
    DEGRADED --> ACTIVE: Recovery
    ACTIVE --> REMOVAL_REQUESTED: Admin Uninstall
    REMOVAL_REQUESTED --> REVOKING
    REVOKING --> REMOVED
    REMOVED --> [*]
    INSTALLING --> FAILED: Compensation
    FAILED --> RECONCILIATION_REQUIRED
```

### 2. Idempotency & Compensation Invariants
- **Strict Idempotency:** Re-submitting an installation request with the same `(tenantId, appId, idempotencyKey)` returns the existing installation record without duplicating grants or webhook registrations.
- **Rollback on Failure:** If connection testing or OAuth grant exchange fails during `INSTALLING`, compensation hooks immediately revoke any provisioned temporary credentials and restore the installation to `FAILED`.
- **Property-Scoped Grants:** Admins explicitly select which properties are bound to the install. An installation is never implicitly organization-wide unless every property is explicitly checked.
