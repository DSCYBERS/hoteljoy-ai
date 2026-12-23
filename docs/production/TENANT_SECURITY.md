# AI Hotel OS — Multi-Tenant Security & Isolation Assurance

## 1. Multi-Tenant Scoping Guarantees
AI Hotel OS enforces strict server-side tenant isolation:

1. **JWT Custom Claims**: Callers present cryptographic JWT tokens carrying `organization_id` and authorized `property_ids`.
2. **Server-Side Enforcement**: Every TanStack Start server function and backend mutation validates caller claims against the target entity before reading or writing data.
3. **Database RLS Policies**: PostgreSQL Row-Level Security policies filter rows by `organization_id = auth.jwt() ->> 'organization_id'`.
4. **Reseller Quarantine**: Resellers are restricted to tenant subscription metadata and white-label themes; access to guest PII, cash registers, or bank accounts is strictly blocked.

---

## 2. Cross-Tenant Denial Evidence (Hotel B vs Hotel A)
- **Test Scenario**: Hotel B Owner (`owner@riverstonehotel.com`, Org: `org_independent_co`) attempted to query Reservation `res_hg_9901` belonging to Hotel A (`org_horizon_group`).
- **Enforced Defense**: Threw `Cross-Tenant Access Violation`. The request was aborted before any database record or guest name was returned.
