# Employee Master Data & Persona Separation — Phase 13

### 1. Conceptual Model Separation
To prevent data contamination, legal entity confusion, and privacy leaks across multi-property hospitality groups, the system enforces strict distinction between:
- `APPLICATION_USER`: Software authentication identity (credentials, WebAuthn, OAuth).
- `EMPLOYEE_PERSON`: Natural human identity (legal name, birthdate, emergency contact, national tax/social security reference).
- `EMPLOYMENT_RELATIONSHIP`: Binding legal contract between an `EMPLOYEE_PERSON` and a specific legal entity (employer), with effective start and end dates, contract type, and wage structure.
- `PROPERTY_ASSIGNMENT`: The physical hotel location(s) where the employee is authorized to work.
- `DEPARTMENT_ASSIGNMENT`: Operational team membership (e.g. Front Desk, Housekeeping, Kitchen, Engineering).
- `PAYROLL_WORKER_REFERENCE`: Identifier used by third-party payroll clearinghouses.

### 2. Field-Level Access Control & Sensitivity Tiers
Employee records are segregated into distinct security categories:
- **Public Directory:** Preferred name, position title, property, department, business email, extension. Visible to authorized peers.
- **Manager Tier:** Scheduled shifts, approved leaves, assigned tasks, skills, and emergency contact. Visible to direct department supervisors.
- **HR Administrative Tier:** Employment contract, legal name, date of birth, address, work eligibility authorization. Restricted to HR admins.
- **Confidential Restricted Tier:** Bank account details, national tax identifiers, salary/wage rate, medical accommodations, and disciplinary records. Restricted to authorized Payroll/HR and legal officers. Ordinary property managers have no access.
