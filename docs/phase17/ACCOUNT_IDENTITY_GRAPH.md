# Phase 17: Account & Ownership Identity Graph
## Entity Disambiguation, Hierarchy & Deduplication

### 1. Entity Classification Matrix
In hospitality, the operator, the real estate owner, and the purchasing entity are frequently distinct:
- `HOTEL_PROPERTY`: The physical property (e.g. "Grand Azure Resort & Spa, Nice").
- `HOTEL_BRAND`: Branded consumer flag (e.g. "Azure Luxury Collection").
- `HOTEL_CHAIN`: Parent corporate hospitality group (e.g. "Azure Hotels Worldwide").
- `MANAGEMENT_COMPANY`: Third-party operating entity managing operations under contract.
- `PROPERTY_OWNER`: Asset owner / REIT owning the real estate.
- `LEGAL_CUSTOMER`: Corporate signatory legally bound to the SaaS contract.
- `PROCUREMENT_ENTITY`: Billing/AP entity that processes invoices and disbursements.
- `SAAS_CUSTOMER_ORGANIZATION`: The provisioned tenant organization in AI Hotel OS.

### 2. Relationship Modeling
Relationships between entities are typed and effective-dated:
```typescript
interface AccountRelationship {
  id: string;
  sourceEntityId: string;
  sourceEntityType: string;
  targetEntityId: string;
  targetEntityType: string;
  relationshipType: 'OWNS' | 'MANAGES' | 'FRANCHISES' | 'PROCURES_FOR' | 'LEGAL_REPRESENTATIVE_OF';
  validFrom: string;
  validTo?: string;
  verificationStatus: 'VERIFIED' | 'SELF_REPORTED' | 'DISPUTED';
}
```

### 3. Account Resolution & Deduplication Rules
Deduplication evaluates four distinct signals:
1. **Verified Domain:** Exact match on primary operational web domain.
2. **Tax ID / Corporate Registry Number:** Exact match on registered corporate identifiers.
3. **Physical Address Geocoding:** Coordinate and normalized street match within 100 meters.
4. **Brand / Management Reference:** Association with verified parent company.

Match outcomes:
- `NEW_ACCOUNT`: No collision detected across any dimension.
- `EXISTING_MATCH`: Exact match on corporate registration or verified domain.
- `POSSIBLE_DUPLICATE`: Fuzzy name or address match requiring human manual review.
- `CONFLICTED_IDENTITY`: Contradictory ownership records (e.g. two entities claiming ownership).
- `INSUFFICIENT_EVIDENCE`: Missing corporate credentials preventing deterministic classification.

*Rule:* Fuzzy string similarity may suggest duplicates to human reviewers, but will NEVER automatically merge separate legal entities.
