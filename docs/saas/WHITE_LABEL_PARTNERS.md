# AI Hotel OS — White-Label Partner & Reseller Architecture

## 1. Commercial White-Label Offering

The White-Label Partner program enables hospitality consultancies, hotel technology vendors, and regional hotel associations to distribute AI Hotel OS under their own corporate identity, custom URL, and bespoke commercial pricing packages.

### Partner Control Capabilities:
- **Custom Brand Identity**: Upload custom logos, platform favicon, brand marks, and customized login portals.
- **Dynamic CSS Theme Variables**: Real-time generation of CSS variables (`--brand-primary`, `--brand-secondary`, `--brand-accent`, `--brand-radius`) applied across guest booking engines and operational dashboards.
- **Dedicated Partner Portal**: Access reseller command centers (`/saas/white-label`) to monitor onboarding pipelines, active customer subscriptions, and revenue shares.

---

## 2. Invariant Reseller Boundaries

To preserve strict privacy and compliance with global data protection laws (GDPR, DPDP Act 2023), white-label reseller partners are subject to strict technical isolation:

| Capability | Permitted | Prohibited |
| :--- | :---: | :---: |
| Brand & Theme Customization | $\checkmark$ | |
| Custom Reseller Hostname Routing | $\checkmark$ | |
| Provisioning New Hotel Organizations | $\checkmark$ | |
| Viewing Aggregated Subscription Metrics | $\checkmark$ | |
| Reading Hotel Guest PII (Names, Passports, Phones) | | $\times$ |
| Accessing Hotel Financial Ledgers & Cash Registers | | $\times$ |
| Viewing or Altering Hotel Bank Settlement Details | | $\times$ |
| Directly Manipulating Hotel Room Inventories | | $\times$ |

*Note: If a customer requests managed technical support from a reseller, access must be explicitly granted via time-bounded, audited support delegations.*
