# AI Hotel OS — White-Label Production 3.0: Tenant Provisioning Saga

## 1. Zero-Touch Provisioning Lifecycle States

```mermaid
stateDiagram-v2
    [*] --> REQUESTED
    REQUESTED --> VALIDATING: Syntax & Sanitization
    VALIDATING --> IDENTITY_VERIFIED: Account Verification
    IDENTITY_VERIFIED --> BILLING_CHECKED: Trial or Card Preauth
    BILLING_CHECKED --> ORGANIZATION_CREATING: Create Tenant Org
    ORGANIZATION_CREATING --> OWNER_GRANT_PENDING: Assign hotel_owner Role
    OWNER_GRANT_PENDING --> DEFAULTS_APPLYING: Apply Hotel Template Defaults
    DEFAULTS_APPLYING --> SUBDOMAIN_PROVISIONING: Reserve Subdomain
    SUBDOMAIN_PROVISIONING --> SETUP_CASE_CREATING: Open Onboarding Wizard
    SETUP_CASE_CREATING --> VERIFYING: Integrity Check
    VERIFYING --> READY: Provisioning Complete
    VERIFYING --> RECOVERY_REQUIRED: Partial Failure
    RECOVERY_REQUIRED --> VALIDATING: Idempotent Resume
    READY --> [*]
```

## 2. Idempotency & Fault Tolerance Guarantees
- **Idempotency Key**: Every signup request carries a unique `idempotencyKey`. Duplicate submissions return the existing provisioning run without creating duplicate tenant records or charging multiple subscriptions.
- **Worker Crash Recovery**: If a provisioning worker process crashes mid-saga, the record status transitions to `RECOVERY_REQUIRED`. Re-running with the same key resumes from the last completed checkpoint (`stepsCompleted` array).
- **Subdomain Collision Protection**: Subdomains are sanitized and checked against a reserved system set (`api`, `app`, `admin`, `system`, `auth`, `billing`, `cloud`, `demo`) and active tenant registrations.
