# Phase 17: Commercial Architecture & Control Plane
## Lead-to-Live-Hotel Commercial Operating System

### 1. Global Commercial Lifecycle Pipeline

```mermaid
flowchart TD
    A[Market Research & Discovery] --> B[Verified Hotel Account]
    B --> C[Lead Qualification & ICP Score]
    C --> D{Outreach Compliance Engine}
    D -- Permitted --> E[Sales Engagement & Activity]
    D -- Blocked / Consent Req --> E1[Suppression / Consent Workflow]
    E --> F[Opportunity Created]
    F --> G[Discovery Workshop]
    G --> H[Synthetic Branded Demo Studio]
    H --> I[Solution-Fit & Capability Truth Review]
    I --> J[CPQ Pricing & Discount Approval]
    J --> K[Versioned Commercial Proposal]
    K --> L[Contract Review & Redline]
    L --> M[E-Signature / Execution Verification]
    M --> N[Closed-Won State]
    N --> O[Idempotent Phase 16 Activation Handoff]
    O --> P[Phase 16 SAGA Tenant Provisioning]
    P --> Q[Phase 15 Production Release Gates]
    Q --> R[Authorized Live Hotel Pilot]
```

### 2. Core Functional Subsystems
1. **Hotel Market Intelligence Registry:** Verified database of hotel properties, chains, management groups, evidenced room counts, official websites, and operating status.
2. **Account & Ownership Identity Graph:** Uniquely models and resolves complex relationships between `HOTEL_PROPERTY`, `HOTEL_BRAND`, `HOTEL_CHAIN`, `MANAGEMENT_COMPANY`, `PROPERTY_OWNER`, and `LEGAL_CUSTOMER`.
3. **Outreach Compliance Engine & Global Suppression Registry:** Multi-jurisdiction policy evaluator (US CAN-SPAM, UK ICO Corporate vs Individual B2B, India TRAI sender IDs & DND checks).
4. **Hospitality Sales CRM & Opportunity Engine:** Manages full B2B sales pipeline from qualification to closed-won, buying committee stakeholder tracking, and activity logging.
5. **Product Capability Truth & Solution Engineering:** Real-time alignment with Phase 15 release tokens. Prevents misrepresenting roadmap or planned modules as production-ready.
6. **Isolated Synthetic Demo Cloud:** Instant instantiation of synthetic 30-room, 80-room, and 200-room hotel demo instances without live data leakage or production credential exposure.
7. **CPQ & Enterprise Deal Desk:** Exact integer/decimal minor-unit pricing for recurring ARR, one-time implementation fees, tiering, multi-property rollups, and tiered discount approval matrix.
8. **Contract Lifecycle Management (CLM) & Signature Verification:** Immutable contract versioning, webhook verification for e-signature callbacks, and manual execution auditing.
9. **Customer Activation Bridge:** Idempotent handoff protocol transferring closed-won opportunities into Phase 16 SAGA provisioning.
10. **Commercial Partner & Reseller Network:** Partner registration, lead attribution, dispute resolution, and conditional commission accrual tied to actual cash collection.
11. **Revenue Operations & Forecasting:** Accurate accounting separation of Pipeline Value, Weighted Pipeline, Contracted ARR/MRR, Billed Revenue, Cash Collected, and NRR/CAC calculations.
12. **Sales AI Governance & Tool Gateway:** 14 bounded AI agent roles operating through safe, read-only or draft-only tools with zero direct write access to canonical hotel operations or pricing rules.
