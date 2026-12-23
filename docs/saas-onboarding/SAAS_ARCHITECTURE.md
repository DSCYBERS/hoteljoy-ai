# AI Hotel OS — Commercial Multi-Tenant SaaS & White-Label Architecture

## 1. Multi-Tier Tenant Hierarchy
```
PLATFORM (AI Hotel OS Cloud Operator)
  │
  ├── WHITE_LABEL_PARTNER (Reseller / Brand Partner)
  │     ├── Brand Assets & Custom Portal Domain (e.g. app.partnerbrand.com)
  │     ├── Approved Plan Catalog & Managed Commissions
  │     └── Subscribed Hotel Organizations (Delegated Admin, No Financial Bypass)
  │
  └── DIRECT_HOTEL_ORGANIZATION (Direct SaaS Customer)
        │
        ├── LEGAL_ENTITIES (Corporate / Tax Registration Entities)
        │     └── BANKING_PROFILES (Flow B Settlement Accounts)
        │
        └── PROPERTIES (Physical Hotel Properties)
              ├── ROOM_TYPES & ROOMS
              ├── STAFF & ROLE-BASED ACCESS
              ├── RATE_PLANS & GST TAX POLICIES
              ├── FIRST_PARTY_OTA_CONNECTIONS (Channel Manager Bindings)
              └── INSTALLED_PLUGINS (Scoped Permissions & Write-Only Secrets)
```

## 2. The Two Separate Payment Economies

### FLOW A: Hotel $\to$ SaaS Company (SaaS Subscription Revenue)
- **Payor**: Hotel Organization Owner
- **Payee**: AI Hotel OS Merchant Account
- **Purpose**: Monthly/Annual SaaS software licenses, per-room charges, white-label reseller fees, add-on module subscriptions.
- **Ledger**: SaaS Platform Accounting Ledger (Phase 11 Platform GL).

### FLOW B: Guest $\to$ Hotel (Hotel Guest Revenue)
- **Payor**: Hotel Guest (Direct Booking / Front Desk / Folio Settlement)
- **Payee**: Hotel's Authorized Merchant Account (e.g. Razorpay, Cashfree, Stripe) $\to$ Hotel's Verified Bank Account.
- **Rule**: Guest payments **NEVER** pass through or settle into the SaaS company's corporate bank account.
- **Ledger**: Hotel Property Operating Folio & Ledger.

## 3. The 12-Stage Hotel Setup Center (/setup)
1. **Welcome & Mode Selection**:
   - `GUIDED_SELF_SERVICE`: Independent hotels, streamlined defaults.
   - `ASSISTED_ONBOARDING`: Migration from legacy PMS/Channel Manager with platform support assistance.
   - `ENTERPRISE_GROUP`: Multi-property, multi-entity hotel chains.
2. **Business & Legal Entity**: Legal name, GSTIN (optional/configurable), corporate address, authorized signatory.
3. **Property Registration**: Name, physical address, check-in/out times, contact details, currency, timezone.
4. **Room Inventory Bulk Setup**: Floor/category matrix, bulk room generation, maintenance/clean initial state.
5. **Pricing, Rate Plans & Tax Rules**: Base rates, meal plans, India GST bracket assignment (5%/12%/18% based on declared tariff).
6. **Staff & Access Management**: Role invitations (GM, Reception, Housekeeping, Revenue, Accountant).
7. **Bank Account Configuration**: Settlement account name, IFSC / routing, masked account number, legal verification.
8. **Payment Gateway Onboarding**: Guided merchant onboarding (Razorpay / Cashfree), test mode trial payment.
9. **First-Party OTA Connectivity**: Channel authorization, room/rate mapping, ARI sync test, cutover approval.
10. **Plugin Marketplace**: Payments, Messaging, Accounting, Smart Locks, AI Agents installation.
11. **Communications & Branding**: Custom logo, brand colors, booking engine subdomain, custom domain DNS verification.
12. **Readiness Audit & Selective Activation**: 100% automated invariant verification before live operational activation.
