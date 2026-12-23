# Phase 16 V2: Tenant Identity, Governance & Contract Graph

## Multi-Entity Relational Model
Enterprise hotel operations span distinct legal and operational entities:

```mermaid
erDiagram
    SAAS_CUSTOMER ||--o{ LEGAL_CUSTOMER_ENTITY : has
    LEGAL_CUSTOMER_ENTITY ||--o{ HOTEL_GROUP : manages
    HOTEL_GROUP ||--o{ HOTEL_BRAND : operates
    HOTEL_BRAND ||--o{ PROPERTY : owns
    PROPERTY ||--|| PRODUCTION_REGION : located_in
    SAAS_CUSTOMER ||--|| PLATFORM_SUBSCRIPTION : contracted_by
```

## Contract Graph Invariants
1. **Ownership Separation**: A hotel management company operating multiple properties cannot access the confidential financial ledgers of another property owner.
2. **Subscription Isolation**: Subscription entitlement updates apply strictly to contracted properties, never propagating across unaffiliated legal entities.
3. **Region Pinning**: Every property is pinned to an authorized regulatory cloud region (e.g. EU_WEST for GDPR compliance).
