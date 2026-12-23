# AI Hotel OS — SaaS 2.0 Durable Tenant Provisioning Saga

## 1. Saga State Machine (12 Lifecycle States)

```mermaid
stateDiagram-v2
    [*] --> REQUESTED
    REQUESTED --> VALIDATING: Validate Email & Org Name
    VALIDATING --> IDENTITY_VERIFIED: Verify User Session
    IDENTITY_VERIFIED --> BILLING_CHECKED: Trial or Card Auth
    BILLING_CHECKED --> ORGANIZATION_CREATING: Create Org Record
    ORGANIZATION_CREATING --> OWNER_GRANT_PENDING: Assign Owner Role
    OWNER_GRANT_PENDING --> DEFAULTS_APPLYING: Apply Hotel Template
    DEFAULTS_APPLYING --> SUBDOMAIN_PROVISIONING: Allocate Subdomain
    SUBDOMAIN_PROVISIONING --> SETUP_CASE_CREATING: Open Onboarding Draft
    SETUP_CASE_CREATING --> VERIFYING: Deterministic Verification
    VERIFYING --> READY: Organization Active
    
    VALIDATING --> FAILED: Invalid Parameters
    SUBDOMAIN_PROVISIONING --> FAILED: Subdomain Collided
    ORGANIZATION_CREATING --> RECOVERY_REQUIRED: Worker Crashed
    RECOVERY_REQUIRED --> VALIDATING: Resume & Replay Saga
```

---

## 2. Idempotency & Crash Recovery Guarantees
- **Idempotency Key Enforcement**: Each provisioning attempt is keyed by `idempotencyKey`. Duplicate requests return the completed record immediately without duplicate organization creation, trial duplication, or billing duplicate charges.
- **Worker Crash Resilience**: If a background worker terminates during execution (e.g. before organization creation), the run is flagged as `RECOVERY_REQUIRED`. A replay through `recoverPartialProvisioning(idempotencyKey)` safely resumes from the point of failure without duplicate resource allocation.
