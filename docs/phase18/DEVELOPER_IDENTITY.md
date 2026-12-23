# Phase 18: Developer Identity & Publisher Trust
## Publisher Organization Vetting, MFA & Accountability

### 1. Developer Organization Classes
1. `INDEPENDENT_DEVELOPER`: Individual software creators subject to identity verification.
2. `SOFTWARE_COMPANY`: Registered corporate software entities with tax identification.
3. `HOTEL_TECHNOLOGY_VENDOR`: Established hospitality software providers (e.g. keycard lock makers, CRM, RMS).
4. `APP_INTEGRATION_PROVIDER`: Specialized integration platforms and certified system integrators.
5. `IMPLEMENTATION_PARTNER`: Certified on-site deployment partners.

### 2. Publisher States
```mermaid
stateDiagram-v2
    [*] --> APPLICATION_RECEIVED
    APPLICATION_RECEIVED --> IDENTITY_REVIEW
    IDENTITY_REVIEW --> DOCUMENTS_PENDING
    DOCUMENTS_PENDING --> VERIFIED
    VERIFIED --> DEVELOPER_ACCESS_ACTIVE
    DEVELOPER_ACCESS_ACTIVE --> RESTRICTED: Rate-Limit / Policy Warning
    DEVELOPER_ACCESS_ACTIVE --> SUSPENDED: Security / IP Finding
    SUSPENDED --> TERMINATED: Irrevocable Breach
```

### 3. Role Scoping & Account Takeover Protection
- **Multi-Factor Authentication (MFA):** Mandatory for all developer account owners and technical administrators.
- **Organization-Level Scoping:** Team members belong to a verified publisher org. API keys and sandbox credentials belong to the organization, not personal accounts.
- **Account Takeover Defenses:** Credential rotation alerts, IP anomaly detection, and session binding to hardware tokens.
