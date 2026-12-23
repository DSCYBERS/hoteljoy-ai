# AI HOTEL OS — PHASE 7: COMMERCIAL SAAS OPERATIONS & REVENUE GOVERNANCE

**Document Version**: 1.0.0  
**Authors**: SaaS Commercial Systems Engineer, Finance & Compliance Lead  

---

## 1. Commercial SaaS Model & Separation of Funds

AI Hotel OS operates as a high-margin enterprise B2B SaaS platform. A fundamental financial invariant must be maintained in all accounting, reporting, and database models:
> **Platform Subscription Revenue (SaaS MRR/ARR)** must be strictly separated from **Hotel Guest Revenue (GMV)** and **OTA Channel Commission Deductions**.
> Under no circumstances shall hotel room sales be reported as AI Hotel OS platform revenue.

---

## 2. Subscription Tiers & Feature Entitlements

| Plan Tier | Target Segment | Pricing Basis | Included Capabilities | Add-on Modules |
|---|---|---|---|---|
| **STARTER** | Independent Boutique (Up to 50 Rooms) | Base monthly fee + $1.50/room/mo | Core PMS, Front Desk, Direct Booking, Basic Invoicing | Revenue Forecaster ($99/mo) |
| **BUSINESS** | Full-Service Hotel / Resort (Up to 250 Rooms) | Base monthly fee + $2.50/room/mo | PMS, F&B POS, KDS, Housekeeping, Dynamic Pricing V2, Night Audit | Advanced OTA Channel Hub ($149/mo) |
| **ENTERPRISE** | Multi-Property Hotel Chain (500+ Rooms) | Custom annual contract | Central CRS, Chain Distribution, White-label Domains, DPDP Vault, Dedicated SRE | Custom ERP / Accounting Connector |
| **GLOBAL_CHAIN** | Multinational Brand (Thousands of Rooms) | Custom enterprise license | Full Platform Sovereign Self-Hosted Deployment, Dedicated Database Clusters | Custom AI Concierge Fine-tuning |

---

## 3. Commercial Reporting & Financial Metrics

The Commercial Engine maintains continuous tracking of:
- **MRR / ARR**: Contracted recurring subscription revenue from active hotel properties.
- **Billed vs. Collected Receivables**: Automated GST-compliant invoice generation, payment gateway reconciliation, and dunning workflows for overdue accounts.
- **Net Revenue Retention (NRR)**: Tracking expansion through add-on property activations and room tier upgrades.
- **Customer Acquisition Cost (CAC) Payback & LTV**: Measured strictly using platform subscription margins.
