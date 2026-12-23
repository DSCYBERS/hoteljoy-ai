# AI Hotel OS — Multi-Tenant Architecture

## 1. Tenant Hierarchy Model

The SaaS platform implements a 5-tier organizational hierarchy ensuring strict separation between platform governance, reseller partner channels, hotel legal entities, and physical operational properties:

```mermaid
graph TD
    A[Platform Owner / Super Admin] --> B[White-Label Reseller Partner]
    A --> C[Direct Hotel Organization]
    B --> D[Partner Managed Organization]
    C --> E[Hotel Legal Entity]
    D --> F[Hotel Legal Entity]
    E --> G[Property 1: Palm Oasis Resort]
    E --> H[Property 2: Palm Oasis Express]
    F --> I[Property 3: Highland Retreat]
```

### Hierarchy Definitions:
1. **Platform Owner (`super_admin`)**: Oversees SaaS subscription billing (Flow A), platform security, plugin registry, global infrastructure, and compliance audits.
2. **White-Label Partner (`reseller`)**: Commercial partners who market AI Hotel OS under their brand and custom domain. **Strict Boundary**: Resellers cannot view guest PII, employee records, or guest settlement bank accounts unless granted explicit delegated support authorization.
3. **Hotel Organization (`hotel_owner`)**: The top-level customer account representing the hospitality company. Owns user licenses, property portfolios, and SaaS subscription billing.
4. **Hotel Legal Entity (`legal_entity`)**: The registered business entity holding the GSTIN/Tax ID, registered physical address, and signatory information. Emits legal tax invoices.
5. **Hotel Property (`general_manager`)**: The physical hotel establishment with its own room inventory, front desk, housekeeping staff, and local merchant gateway.

---

## 2. Row-Level Security (RLS) Isolation Strategy

Every multi-tenant table in PostgreSQL enforces RLS matching `organization_id` derived from the caller's verified JWT:

```sql
-- Pattern for operational tables
ALTER TABLE hotel_properties ENABLE ROW LEVEL SECURITY;

CREATE POLICY tenant_isolation_policy ON hotel_properties
    FOR ALL
    USING (
        organization_id = auth.jwt() ->> 'organization_id'
        OR auth.jwt() ->> 'role' = 'super_admin'
    );
```

### Data Quarantine Guarantees:
- **Reseller Partitioning**: Reseller queries are restricted to metadata: tenant subscription status, seat counts, and white-label theme settings.
- **Financial Segregation**: Bank settlement details (`hotel_banking_profiles`) and API secrets (`hotel_payment_gateways`) are accessible only to authorized `hotel_owner` roles.
- **Audit Logging**: All cross-tenant support escalations emit immutable audit events to `audit_logs` recording timestamp, actor, organization, and action.
