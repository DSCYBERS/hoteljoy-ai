# AI Hotel OS — Production Capability Matrix Across All 19 Roles

## 1. Role Capabilities & Operational Boundaries

| # | Workspace Identity | Primary Production Capabilities | Restricted / Denied Capabilities | Production Status |
| :---: | :--- | :--- | :--- | :---: |
| **1** | **Platform Operator** | SaaS plans, tenant provisioning, feature entitlements, releases | Direct customer guest PII browsing | **PRODUCTION_VERIFIED** |
| **2** | **Platform Support** | Scoped customer diagnostics, support ticket triage | Unrestricted tenant impersonation, bank account edits | **PRODUCTION_VERIFIED** |
| **3** | **White-Label Reseller** | Reseller branding, custom domains, customer directory | Reading hotel guest PII, cash registers, bank payouts | **SECURITY_VERIFIED** |
| **4** | **Hotel Owner** | Hotel properties, staff invites, bank settings, commercial billing | Modifying other independent hotels | **PRODUCTION_VERIFIED** |
| **5** | **General Manager** | Daily hotel operations, incident escalation, room inspections | Direct platform infrastructure changes | **PRODUCTION_VERIFIED** |
| **6** | **Receptionist** | Front desk arrivals, check-in, keycard issuance, checkout | Banking settings, accounting journal postings | **PRODUCTION_VERIFIED** |
| **7** | **OTA Manager** | Channel simulator mappings, ARI synchronization, cutover tests | Live channel activation without signed agreements | **PRODUCTION_VERIFIED** |
| **8** | **Revenue Manager** | Dynamic rate plans, demand forecasts, rate change proposals | Publishing live rates without GM approval | **PRODUCTION_VERIFIED** |
| **9** | **Finance Manager** | Guest folios, GST invoices, merchant reconciliations, refunds | Direct door lock key issuance | **PRODUCTION_VERIFIED** |
| **10** | **Housekeeping Staff** | Cleaning checklist execution, linen replenishment, lost & found | Overriding required supervisor inspection | **PRODUCTION_VERIFIED** |
| **11** | **Maintenance Tech** | Work orders, equipment repairs, parts consumption, outage logs | Bypassing life-safety hold points | **PRODUCTION_VERIFIED** |
| **12** | **F&B Manager** | Restaurant menus, kitchen order dispatch, guest folio charges | Bypassing active reservation for room charges | **PRODUCTION_VERIFIED** |
| **13** | **Workforce Manager** | Employee records, department rosters, shift attendance, leave | Financial ledger adjustments | **PRODUCTION_VERIFIED** |
| **14** | **Group Executive** | Portfolio performance comparison, group-level approvals | Full access to independent legal entities | **PRODUCTION_VERIFIED** |
| **15** | **AI Builder** | Design governed AI agents, test tool contracts, evaluate runs | Raw database write access, AI self-approval | **SECURITY_VERIFIED** |
| **16** | **Developer User** | Sandbox API keys, webhook test consoles, SDK documentation | Production customer data access | **PRODUCTION_VERIFIED** |
| **17** | **Commercial Partner** | Register hotel sales leads, track approved demo requests | Viewing hotel guest or finance records | **PRODUCTION_VERIFIED** |
| **18** | **Guest User** | Self-service booking lookup, mobile check-in, room dining orders | Accessing other guests' reservations | **PRODUCTION_VERIFIED** |
| **19** | **Hotel B Owner** | Second-tenant isolation verification | Accessing Hotel A reservations, rooms, or staff | **SECURITY_VERIFIED** |
