# Staff Access Lifecycle & Session Revocation — Phase 13

### 1. Connection with Enterprise RBAC
Employment does not grant blanket software access. Application access requires:
- Explicit role provisioning scoped to authorized properties and departments.
- Time-bounded validity for temporary or seasonal hospitality contracts.
- Multifactor authentication (MFA) required for HR, Payroll, and Finance administrators.

### 2. Immediate Offboarding Session Revocation
When an employee transitions to `OFFBOARDING` or `SEPARATED`:
- Active staff portal and mobile app sessions are immediately invalidated.
- API tokens, OAuth refresh tokens, and passwords are revoked.
- Hardware keycard credentials and physical lock permissions are revoked via Phase 10 IoT gateway.
- Company assets and hardware terminals are inventoried and marked for recovery.
