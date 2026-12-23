# AI Hotel OS — SaaS 2.0 Control Plane vs Data Plane Architecture

## 1. Architectural Separation

AI Hotel OS strictly isolates the **Global SaaS Control Plane** from individual **Hotel Operational Data Planes**:

```mermaid
graph TD
    subgraph ControlPlane["GLOBAL SAAS CONTROL PLANE"]
        TenantFactory["Tenant Provisioning Factory"]
        PlanEngine["Plan & Entitlement Engine"]
        BillingLifecycle["Subscription & Metering Engine"]
        DomainManager["Custom Domain Manager"]
        PluginRegistry["Plugin Marketplace & Registry"]
        SupportTriage["Support & Health Monitoring"]
    end

    subgraph DataPlane["HOTEL OPERATIONAL DATA PLANE (Per Tenant)"]
        PMS["Front Desk & PMS (Check-in / Folios)"]
        SmartLocks["Smart Door Locks (Salto KS)"]
        BookingEngine["Direct Guest Booking Engine"]
        OTASync["First-Party OTA Channel Manager"]
        HotelLedgers["Hotel Financial & Tax Ledgers"]
    end

    ControlPlane -.->|Provisions & Governs| DataPlane
```

### Essential Architectural Invariant:
**If the SaaS billing dashboard, central marketing site, or white-label control panel experiences an outage, an otherwise healthy hotel's live reservations, room inventory, guest check-in folios, and smart door locks MUST continue operating uninterrupted.**

---

## 2. Invariant Verification Evidence
The control plane outage isolation was explicitly simulated and validated in Test 58:
```typescript
const res = entitlementAndMetering.simulateControlPlaneOutage("org_outage_58");
expect(res.controlPlaneStatus).toBe("OFFLINE");
expect(res.hotelDataPlaneStatus).toBe("ONLINE");
expect(res.reservationsOperational).toBe(true);
```
Hotel data plane services cache operational entitlements locally and operate with graceful degradation during upstream billing interruptions.
