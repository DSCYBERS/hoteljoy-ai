# PHASE 13 V2 — GLOBAL EMPLOYEE TRUST GRAPH
## Verified Identity, Legal Employers & Multi-Property Relationships

### 1. Conceptual Graph Model
The Employee Trust Graph models verified employment relationships without duplicating employee identities across hotel properties or conflating software login accounts with natural persons.

```mermaid
graph TD
    User["APPLICATION_USER (Auth / Credentials)"]
    Person["EMPLOYEE_PERSON (Natural Identity / Encrypted Tax ID)"]
    Employer["LEGAL_EMPLOYER (Corporate Legal Entity)"]
    Contract["EMPLOYMENT_CONTRACT (Terms, Grade, Base Salary)"]
    Property["HOTEL_PROPERTY (Home Property)"]
    Dept["DEPARTMENT (Operational Unit)"]
    CostCenter["COST_CENTER (GL Accounting Node)"]
    ReliefProp["HOTEL_PROPERTY (Temporary Relief Property)"]

    User -->|AUTHENTICATES| Person
    Person -->|EMPLOYED_BY| Employer
    Employer -->|ISSUES| Contract
    Contract -->|BINDS| Person
    Person -->|ASSIGNED_TO| Property
    Person -->|WORKS_IN| Dept
    Contract -->|CHARGED_TO| CostCenter
    Person -.->|TEMPORARILY_ASSIGNED_TO| ReliefProp
```

### 2. Entity Specifications
- **`EMPLOYEE_PERSON`**: Legal name, encrypted tax identifier (SSN/PAN/Aadhaar/National ID), emergency contacts, accommodation restrictions (without medical diagnostic details).
- **`LEGAL_EMPLOYER`**: Corporate legal entity registered under specific jurisdictions (e.g., Hospitality Services Pvt Ltd vs Luxury Resorts Inc). Never inferred from the active hotel property.
- **`EMPLOYMENT_RELATIONSHIP`**: Binding contract between Person and Legal Employer. Tracks contract type (`FULL_TIME`, `PART_TIME`, `CONTRACTOR`, `CASUAL`), pay basis (`HOURLY`, `SALARIED`), standard weekly hours, and effective start/end dates.
- **`PROPERTY_ASSIGNMENT`**: Maps employees to properties (`PRIMARY` home property vs `SECONDARY` floating / relief property).
- **`COST_CENTER_ALLOCATION`**: Direct link to Phase 11 General Ledger subledger nodes for departmental labor cost accounting.
