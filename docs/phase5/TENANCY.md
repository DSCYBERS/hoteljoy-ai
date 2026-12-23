# Phase 5: Multi-Tenant Architecture & Enterprise Organization Hierarchy

## 1. Tenancy Model Overview

AI Hotel OS Phase 5 implements a hierarchical, isolated multi-tenant architecture designed to support independent hotel operators, multi-brand chains, luxury resort clusters, and corporate hospitality conglomerates.

```mermaid
graph TD
    Platform[Platform Control Plane]
    Org[Organization / Tenant e.g. Royal Orchid Hospitality]
    Sub[Subscription & Plan Entitlements]
    Brand1[Brand A: Royal Orchid Luxury]
    Brand2[Brand B: Orchid Express]
    Prop1[Property 1: Royal Orchid Bangalore]
    Prop2[Property 2: Royal Orchid Heritage Jaipur]
    Prop3[Property 3: Orchid Express Airport]

    Platform --> Org
    Org --> Sub
    Org --> Brand1
    Org --> Brand2
    Brand1 --> Prop1
    Brand1 --> Prop2
    Brand2 --> Prop3
```

---

## 2. Organization & Property Scoping Rules

1. **Strict Object-Level Authorization**:
   - Every database record (rooms, rate plans, reservations, folios, inventory) belongs to an explicit `organization_id` and `property_id`.
   - All backend queries must include `WHERE organization_id = :orgId AND property_id = :propId` filters.

2. **Role Hierarchy & Scoping**:
   - `PLATFORM_ADMIN`: Global infrastructure, tenant provisioning, system health.
   - `ORGANIZATION_OWNER`: Organization-wide billing, cross-property reporting, staff invitations, brand management.
   - `BRAND_ADMIN`: Manages properties, websites, and marketing campaigns within a specific brand.
   - `REGIONAL_DIRECTOR`: Cross-property operations and revenue oversight across an assigned cluster of properties.
   - `GENERAL_MANAGER`: Full operational authority over an assigned property.
   - `FRONT_DESK_AGENT`, `HOUSEKEEPING_STAFF`, `RESTAURANT_CASHIER`: Strictly bounded to their single assigned property.

3. **Cross-Property Guest Data Boundaries**:
   - Guest profile information collected at Property A is **not** automatically accessible to staff at Property B without explicit guest consent or an authorized corporate sharing agreement.
   - In accordance with DPDP (Digital Personal Data Protection Act) 2025 guidelines, guest data minimization is enforced at every layer.

---

## 3. SaaS Tenant Lifecycle State Machine

```mermaid
stateDiagram-v2
    [*] --> ONBOARDING
    ONBOARDING --> TRIAL
    ONBOARDING --> ACTIVE
    TRIAL --> ACTIVE
    TRIAL --> RESTRICTED
    ACTIVE --> GRACE_PERIOD : Payment Failure / Renewal Lapse
    GRACE_PERIOD --> ACTIVE : Payment Resolved
    GRACE_PERIOD --> RESTRICTED : Grace Window Expired
    RESTRICTED --> SUSPENDED : 30 Days Delinquency
    SUSPENDED --> ACTIVE : Account Reactivated
    SUSPENDED --> CLOSED : Account Decommissioned
    CLOSED --> [*]
```

### Data Continuity Safeguards
- **Reservation Preservation**: When a subscription lapses or enters `RESTRICTED` / `SUSPENDED`, existing guest reservations and active stays are **never deleted**.
- **Physical Safety Guarantee**: Keycard encoders and front-desk departure workflows remain functional to ensure guest safety and checkout capability.
- **Financial Record Retention**: Invoices, tax records, and folios remain locked and exportable for lawful statutory retention periods (minimum 7 years).
