# AI Hotel OS — SaaS Billing, Plans & Operational Continuity Safeguards

## 1. Commercial Subscription Plans

AI Hotel OS offers tiered commercial subscription plans designed to scale from independent boutique hotels to multinational hotel chains:

| Plan Identifier | Target Tier | Max Properties | Max Rooms | Core Entitlements | Price |
| :--- | :--- | :---: | :---: | :--- | :--- |
| `STARTER_BOUTIQUE` | Bed & Breakfasts & Small Inns | 1 | 25 | Direct Booking Engine, PMS, Invoicing, Basic Reports | $99 / mo |
| `GROWTH_HOTEL` | Boutique Hotels & Resorts | 3 | 100 | Everything in Starter + First-Party OTA Channel Manager, Revenue AI, Multi-user Staff Access | $249 / mo |
| `ENTERPRISE_CHAIN` | Hotel Groups & Multi-Property Chains | Unlimited | Unlimited | Everything in Growth + Multi-entity Consolidation, Custom Domain SSL, Unlimited Plugins, Dedicated Account Manager | $799 / mo |
| `WHITE_LABEL_RESELLER` | Agency & Reseller Partners | Custom | Custom | Complete White-Label Portal, Custom Reseller Domain, Wholesale Tier Pricing, Commission Ledgers | $1,499 / mo |

---

## 2. 14-Day Grace Period & Operational Continuity Safeguard

### The Fundamental Rule:
A failure in a hotel organization's SaaS subscription payment (Flow A) **must never abruptly shut down hotel front desk operations, lock out in-house guests, or incapacitate smart door locks**.

### Operational Safeguard Lifecycle:
```mermaid
stateDiagram-v2
    [*] --> Active: Successful Subscription Payment
    Active --> PastDue: Payment Fails / Card Expired
    PastDue --> GracePeriod: 14-Day Grace Period Initiated
    
    state GracePeriod {
        FrontDeskOperations: Active (Full Access)
        GuestCheckIn: Active (Full Access)
        SmartLocks: Active (Full Access)
        DirectBookings: Active (Full Access)
        AdminBanner: Amber Banner Visible to Owner
        NewPropertyCreation: Restricted
    }
    
    GracePeriod --> Active: Payment Resolved
    GracePeriod --> ReadOnlyAudit: Day 15+ (Critical Restricted Mode)
```

- **Grace Period (Days 1–14)**:
  - All operational workflows remain 100% accessible to front desk staff, housekeeping, and guests.
  - Non-intrusive warning notification displayed exclusively to the `hotel_owner`.
  - Administrative creation of new properties or massive OTA rate syncs may be throttled.
- **Critical Restricted Mode (Day 15+)**:
  - Direct write access to administrative settings is restricted, but **guest folio checkout, emergency door unlocks, and historical ledger audit views remain intact**.
