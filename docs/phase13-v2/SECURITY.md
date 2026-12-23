# PHASE 13 V2 — ZERO-TRUST HR CYBERSECURITY & IAM
## Least Privilege, Field Encryption, Separation of Duties & Session Revocation

### 1. Threat Model & Mitigations
- **Cross-Tenant Data Exposure:** Blocked via PostgreSQL Row-Level Security (RLS) enforcing `tenant_id` and legal entity scoping on all tables.
- **Salary Snooping by Line Managers:** Line supervisors can only view hours, schedule templates, and skill certifications; compensation fields (`base_salary_cents`, `hourly_rate_cents`) require elevated `HR_FINANCE_ADMIN` role grants.
- **Confidential Case Leaks:** Handled via dedicated case access tables (`confidential_hr_case_access_grants`). Accused supervisors are explicitly denied access.
- **Immediate Separation Revocation:** When an employee is marked `TERMINATING` or `SEPARATED`, their active sessions and API refresh tokens are immediately revoked. Subsequent clock-ins and system access are rejected.

### 2. Separation of Duties in Payroll
$$\text{Payroll Preparer} \neq \text{Payroll Approver} \neq \text{Export Authorizer}$$
A single individual cannot draft, approve, and export a payroll batch to an external clearinghouse.
