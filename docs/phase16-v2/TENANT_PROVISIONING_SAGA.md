# Phase 16 V2: Durable Tenant Provisioning as a Distributed SAGA

## SAGA Lifecycle States
Provisioning executes through a 13-state distributed state machine:
1. `REQUESTED`: Initial payload received with idempotency key.
2. `ELIGIBILITY_CHECK`: Quota, subscription tier, and customer verification.
3. `APPROVAL_REQUIRED`: Enterprise high-quota requests held for executive approval.
4. `APPROVED`: Sign-off confirmed by provisioning authority.
5. `RESOURCE_PLANNING`: Calculation of dedicated schema, queue partitions, and KMS keys.
6. `PROVISIONING`: Dispatching resource initialization steps.
7. `SECURITY_VALIDATION`: Isolation boundaries and tenant RLS verification.
8. `CONFIGURATION`: Seeding baseline roles, currencies, and tax codes.
9. `VERIFICATION`: Synthetic dry-run probe confirming connectivity.
10. `READY_FOR_ONBOARDING`: Tenant ready for property setup.
11. `FAILED`: Terminal failure in compensation.
12. `RECONCILIATION_REQUIRED`: Network timeout or crash during execution requiring operator adoption.
13. `CANCELLED`: User or authority cancellation prior to resource allocation.

## SAGA Compensation Invariants
- **Forward-Fix Priority**: Partial resource creations are adopted and reconciled rather than destructively deleted.
- **Worker Crash Safety**: If worker crashes after database commit, subsequent retries reconcile the actual cloud state.
