# Phase 5: SaaS Subscriptions, Entitlements & Metering

## 1. Subscription & Entitlement Architecture

The SaaS Billing Engine manages subscription tiers, feature flags, property limits, and usage metering for tenant organizations.

```mermaid
graph TD
    Plan[Subscription Plan e.g. ENTERPRISE_CHAIN]
    Entitlements[Entitlements Matrix]
    Org[Tenant Organization]
    Meter[Usage Metering: Properties, Rooms, API Calls, Marketing Messages]
    Invoice[Monthly Subscription Invoices]

    Plan --> Entitlements
    Plan --> Invoice
    Org --> Plan
    Org --> Meter
```

---

## 2. Invariants & Business Safeguards

1. **Deterministic Feature Entitlement**:
   - Capabilities (e.g., `CUSTOM_DOMAINS`, `CORPORATE_PORTAL`, `WHITE_LABEL_WEBSITES`, `AI_GROWTH_AGENT`, `INTEGRATION_MARKETPLACE`) are checked deterministically on the backend via `EntitlementService.hasEntitlement(organizationId, featureKey)`.

2. **Grace Periods & Delinquency Handling**:
   - In the event of payment failure, tenants enter a 14-day `GRACE_PERIOD`.
   - After 14 days, the tenant moves to `RESTRICTED` (creation of new properties or rate plans blocked, but existing operations continue).
   - Only after 60 days of persistent failure does the platform transition to `SUSPENDED`.

3. **Zero Destruction of Hospitality Records**:
   - Subscription changes, downgrades, or cancellations **never delete guest stays, folio records, or room inventories**.
