# Phase 5: Enterprise Multi-Property SaaS, Direct Commerce & Guest Growth OS — Architecture Specification

## 1. System Vision & Five-Phase Alignment

AI Hotel OS evolves from a single-hotel operating system into an enterprise-grade hospitality SaaS platform. It powers hotel chains, independent boutique collections, luxury resorts, and hospitality management groups with central governance and property-level operational autonomy.

### Complete Five-Phase Platform Hierarchy
```mermaid
graph TD
    P5[Phase 5: Enterprise SaaS, Direct Commerce & Guest Ecosystem]
    P4[Phase 4: Hotel Operations Super Hub - Front Desk, POS, KDS, Housekeeping, Night Audit]
    P3[Phase 3: AI Revenue Command Center - Forecasting, Rate Engine, Dynamic Pricing]
    P2[Phase 2: Global OTA Channel Manager - 2-Way ARI Sync, Connectivity Adapters]
    P1[Phase 1: Canonical PMS & CRS - Physical Rooms, Reservations, Invoices, Billing]

    P5 --> P4
    P5 --> P3
    P5 --> P2
    P5 --> P1
```

---

## 2. Enterprise Organization Hierarchy

```
PLATFORM CONTROL PLANE
  └── ORGANIZATION (Tenant Account e.g., "Taj Group", "Orchid Hospitality")
        ├── SUBSCRIPTION & ENTITLEMENTS (Plan, Quotas, Usage Meters)
        ├── BRAND (e.g., "Orchid Grand", "Orchid Heritage", "Orchid Express")
        │     └── WEBSITES & CUSTOM DOMAINS (White-label styling, DNS routing)
        ├── PROPERTY (e.g., "The Grand Orchid Mumbai", "Orchid Heritage Jaipur")
        │     ├── ROOMS & CANONICAL INVENTORY
        │     ├── RATE PLANS & CANONICAL RESTRICTIONS
        │     ├── RESERVATIONS & FOLIOS
        │     ├── STAFF ROLES & OPERATIONAL SCOPE
        │     └── HARDWARE & OUTLETS
        ├── CENTRAL GUEST CRM & LOYALTY PROGRAM
        │     ├── Verified Guest Identities & Privacy Consent Receipts
        │     └── Points Ledger, Tier Rules, and Redemption Liability
        ├── CORPORATE ACCOUNTS (B2B Travel Portals, Negotiated Contracts)
        ├── TRAVEL AGENCIES (B2B Agency Portals, Commission Rules)
        └── INTEGRATIONS & WEBHOOKS (Signed Events, Scoped Permissions)
```

---

## 3. Core Architectural Invariants

1. **One Canonical Source of Truth**:
   Every direct booking, corporate reservation, OTA booking, and loyalty stay commits transactionally into the canonical PMS/CRS reservation store (`reservations`, `inventory_days`, `folios`). No independent or shadow inventory pools are created.

2. **Durable Inventory Outbox Sync**:
   Every direct booking instantly updates physical room availability and emits an outbox event (`reservation.created`) consumed by the Phase 2 OTA Channel Manager to update Booking.com, Expedia, and Agoda without race conditions.

3. **Multi-Tenant Data Isolation**:
   Every data query and business mutation is scoped by `organization_id` and authorized against `property_id`. Cross-property analytics require explicitly assigned roles (`ORGANIZATION_OWNER`, `REGIONAL_DIRECTOR`, `BRAND_ADMIN`). Property-level staff cannot access unrelated properties or foreign guest records.

4. **Auditable Financial & Points Ledgers**:
   - Monetary transactions use integer minor units (cents / paise) to prevent floating-point drift.
   - Loyalty points use an immutable ledger with timestamps, staff IDs, reference document links, and expiration timestamps. No un-audited points balance edits.

5. **Consent-First Marketing & Privacy (DPDP 2025 Compliance)**:
   - Explicit purpose-based consent receipts.
   - Separate transactional vs. marketing communication streams.
   - Strict prohibition against using OTA guest contact information for unsolicited hotel marketing campaigns.

6. **Decoupled SaaS Lifecycle & Continuity Safeguards**:
   - Tenant billing states (`ONBOARDING`, `TRIAL`, `ACTIVE`, `GRACE_PERIOD`, `RESTRICTED`, `SUSPENDED`, `CLOSED`) govern administrative platform access and new feature provisioning.
   - A tenant moving into `RESTRICTED` or `SUSPENDED` preserves all active guest stays, physical room keycards, and financial ledger history.
