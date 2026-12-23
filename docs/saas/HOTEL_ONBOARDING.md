# AI Hotel OS — 12-Stage Hotel Onboarding Wizard

## 1. Stage-by-Stage Specification

| Step # | Stage Identifier | Core Functionality & Capabilities | Enforced Guardrails & Invariants |
| :---: | :--- | :--- | :--- |
| **1** | `WELCOME_AND_MODE` | Welcome greeting, setup mode selection (`GUIDED_SELF_SERVICE`, `ASSISTED_ONBOARDING`, `ENTERPRISE_GROUP`), pre-flight overview. | Mode recorded in onboarding draft state. |
| **2** | `BUSINESS_AND_LEGAL` | Legal business entity name, GSTIN/Tax ID, registered physical address, designated signatory. | Mandates legal name and address before proceeding to room inventory. |
| **3** | `PROPERTY_REGISTRATION` | Hotel trade name, location coordinates, check-in (14:00) / check-out (11:00) policies, local currency (INR/USD/EUR), timezone. | Operating currency locked to entity country. |
| **4** | `ROOM_INVENTORY` | Category definition (Deluxe, Suite, Standard), bulk floor generator (e.g. 5 floors x 17 rooms = 85 rooms), base occupancies. | Rooms remain local-only in draft status; zero premature OTA publication. |
| **5** | `PRICING_AND_TAX` | Declared baseline tariff, dynamic rate plan activation, statutory GST bracket calculation (12% vs 18%). | Validates Indian GST compliance on room tariff thresholds. |
| **6** | `STAFF_AND_ACCESS` | Multi-role invitation dispatch: General Manager, Front Desk Receptionist, Housekeeping Supervisor, Financial Accountant. | Restricts administrative permission assignment to verified owner. |
| **7** | `BANKING_AND_SETTLEMENT` | Hotel settlement account details (Flow B), IFSC / Routing code, masked account validation, zero sensitive bank passwords. | Strictly rejects storage of online banking passwords, UPI PINs, or raw OTPs. |
| **8** | `PAYMENT_GATEWAY` | Direct integration with Razorpay, Cashfree, Stripe, and Pay-at-Property. Test mode sandbox verification. | Gateway credentials route funds directly into hotel's settlement bank account. |
| **9** | `OTA_CHANNELS` | Direct connection to Booking.com, Expedia, Agoda, Airbnb via canonical Channel Manager adapter with 13 capability states. | Dual-publisher cutover signoff required by GM/Owner before live sync. |
| **10** | `PLUGIN_MARKETPLACE` | 1-Click activation of certified hospitality plugins: Salto Door Locks, Tally Prime Accounting, WhatsApp Guest Concierge, POS. | Scoped permissions, write-only secrets, uninstallation preserves financial ledgers. |
| **11** | `COMMUNICATIONS_BRANDING` | Brand logo upload, primary and accent theme colors, direct booking engine hero banner, custom vanity domain routing. | Tax invoices must clearly state registered legal entity name regardless of brand. |
| **12** | `READINESS_AND_ACTIVATION` | 10-Gate automated operational audit evaluating `FULL_ACTIVATION`, `GO_WITH_RESTRICTIONS`, or `NO_GO`. | Blocks activation if legal entity, property, inventory, or bank settlement fails. |
