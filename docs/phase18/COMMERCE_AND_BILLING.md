# Phase 18: Marketplace Commerce & Billing Coordination
## Monetization Models, Subscriptions & Invoicing Separation

### 1. Supported Monetization Models
1. `FREE`: Open access applications (e.g. basic reporting tools, free guest messaging connectors).
2. `FREE_TIER_WITH_LIMITS`: Free up to fixed volume (e.g. 100 SMS/mo), paid usage thereafter.
3. `MONTHLY_SUBSCRIPTION`: Flat recurring fee billed per hotel tenant.
4. `PER_ROOM_SUBSCRIPTION`: Scaled recurring fee multiplied by active room count.
5. `ONE_TIME_IMPLEMENTATION`: Setup fee billed at installation.

### 2. Money Separation Discipline
To ensure strict regulatory compliance and prevent money commingling:
- **Guest Folios vs App Charges:** Marketplace subscription fees are billed directly to the hotel management entity via the SaaS platform subscription account. They are NEVER posted to guest folios or room charges.
- **SaaS Platform Revenue vs Developer Payouts:** Marketplace billing collects gross fees from the customer and credits the developer's settlement subledger minus the agreed platform commission.
- **Exact Minor Units:** All financial arithmetic uses integer cents/minor units to prevent rounding discrepancies.
