# AI Hotel OS — White-Label Production 3.0: System Architecture & Boundaries

## 1. Multi-Tiered Product Hierarchy
```mermaid
flowchart TD
    PO["Platform Control Plane (Platform Owner & Operator)"]
    WLR["White-Label Resellers (Horizon Partners)"]
    HO["Hotel Organizations (Horizon Hotels / Riverstone Hotels)"]
    HP["Hotel Properties (Horizon Grand / Horizon Boutique)"]
    DEPT["Departmental Workspaces (Front Desk, Revenue, Housekeeping)"]
    GUEST["Guest Portals & Direct Booking"]

    PO --> WLR
    PO --> HO
    WLR -.->|"Managed Sales & Branded Billing"| HO
    HO --> HP
    HP --> DEPT
    HP --> GUEST
```

## 2. Four Decoupled Architectural Planes

### A. Commercial Control Plane
- **Scope**: Tenant registration, subscription billing, plan entitlements, reseller contracts, domain verification, and global data source licenses.
- **Resilience**: Independent of hotel guest check-in; an outage in the commercial control plane does **not** stop room lock operations or guest stay extensions.

### B. Hotel Operational Data Plane
- **Scope**: PMS core, room inventory, rate plans, front desk folios, housekeeping, payments, and first-party OTA ARI feeds.
- **Authority**: Canonical single source of truth for hotel financial records and room availability.

### C. Demand Intelligence Platform
- **Scope**: Global event ingestion, venue catchments, travel knowledge graph, weather and search indices, and ensemble forecasting models.
- **Contractual Governance**: Enforces license rights, prevents unauthorized reseller syndication, and computes distance attenuation.

### D. Hotel Intelligence Application
- **Scope**: Hotel-specific demand radar, executive daily briefing, Top 3 opportunity decision cards, What-If simulator, and RBAC revenue approvals.
- **Privacy**: Hotel booking data and proprietary rate strategies are strictly tenant-isolated.
