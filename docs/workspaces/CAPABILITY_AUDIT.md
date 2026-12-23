# AI Hotel OS — Workspace Capability Audit & Transformation Matrix

## 1. Executive Summary
This audit inspects the 19 role-based workspaces across AI Hotel OS, cataloging their business purpose, authorized user roles, canonical domain services, database tables, and production status.

---

## 2. Comprehensive Workspace Audit Matrix (19 Roles)

| # | Workspace Identity | Primary Business Purpose | Canonical Domain Owner | Key Database Tables | Real-World Operational Status |
| :---: | :--- | :--- | :--- | :--- | :---: |
| **1** | **Platform Operator** | Provision hotels, SaaS subscriptions, provider integrations, releases, and platform governance | `saas-control-plane.server.ts`, `tenant-factory.server.ts` | `organizations`, `properties`, `tenant_provisioning_runs` | **PRODUCTION_VERIFIED** |
| **2** | **Platform Support** | Investigate customer incidents, perform authorized diagnostics, manage support cases | `customer-reliability.server.ts` | `tenant_support_cases`, `tenant_support_access_grants` | **PRODUCTION_VERIFIED** |
| **3** | **White-Label Reseller** | Configure custom branding, manage reseller domains, monitor customer subscriptions | `reseller-and-enterprise.server.ts` | `saas_resellers`, `hotel_custom_domains` | **SECURITY_VERIFIED** |
| **4** | **Hotel Owner** | Control hotel company, properties, staff invitations, banking profiles, and setup activations | `hotel-onboarding-wizard.server.ts`, `banking-and-payments.server.ts` | `hotel_legal_entities`, `hotel_banking_profiles` | **PRODUCTION_VERIFIED** |
| **5** | **General Manager** | Oversee daily operations, department performance, operational incidents, and staff shifts | `front-desk.server.ts`, `sla-engine.server.ts` | `operational_audits`, `staff_workforce` | **PRODUCTION_VERIFIED** |
| **6** | **Receptionist** | Front desk arrivals/departures, room assignments, guest check-in, folio payments, and checkout | `front-desk.server.ts`, `room-state.server.ts` | `reservations`, `rooms`, `guest_profiles` | **PRODUCTION_VERIFIED** |
| **7** | **OTA Manager** | Configure approved OTA channels, map rates/rooms, monitor ARI synchronization, resolve errors | `self-service-ota-adapter.server.ts`, `ota.functions.ts` | `ota_mappings`, `ota_ari_jobs`, `ota_connections` | **PRODUCTION_VERIFIED** |
| **8** | **Revenue Manager** | Configure rate plans, analyze demand forecasts, manage restrictions, approve rate proposals | `revenue-command.functions.ts`, `revenue.server.ts` | `rate_plans`, `pricing_rules`, `rate_proposals` | **PRODUCTION_VERIFIED** |
| **9** | **Finance Manager** | Manage guest folios, GST invoices, merchant reconciliations, and approved refund requests | `unified-folio.server.ts`, `finance-erp.functions.ts` | `billing_invoices`, `folio_line_items`, `general_ledger` | **PRODUCTION_VERIFIED** |
| **10** | **Housekeeping Staff** | Cleaning task assignments, checklist execution, linen replenishment, and room inspections | `housekeeping.server.ts`, `room-state.server.ts` | `housekeeping_tasks`, `room_turnovers` | **PRODUCTION_VERIFIED** |
| **11** | **Maintenance Tech** | Manage work orders, repairs, parts consumption, and room serviceability outages | `maintenance.server.ts` | `maintenance_tickets`, `asset_records` | **PRODUCTION_VERIFIED** |
| **12** | **F&B Manager** | Manage restaurant menus, POS orders, kitchen display, table/room service, and folio charges | `restaurant-pos.server.ts`, `kitchen.server.ts` | `pos_orders`, `pos_order_lines`, `menu_items` | **PRODUCTION_VERIFIED** |
| **13** | **Workforce Manager** | Manage staff records, shift scheduling, attendance, leave approvals, and training | `staff-workforce.server.ts`, `staff.functions.ts` | `staff_profiles`, `staff_shifts`, `leave_requests` | **PRODUCTION_VERIFIED** |
| **14** | **Group Executive** | Portfolio benchmarking, cross-property KPI consolidation, and group-level approvals | `executive-intelligence.functions.ts` | `group_portfolio_snapshots`, `enterprise_policies` | **PRODUCTION_VERIFIED** |
| **15** | **AI Builder** | Build and test governed hotel AI agents with typed tool contracts and diff review | `setup-copilot.server.ts`, `enterprise-agents.server.ts` | `setup_copilot_drafts`, `setup_approvals` | **SECURITY_VERIFIED** |
| **16** | **Developer Portal** | Sandbox API keys, webhook test consoles, SDK documentation, and marketplace submissions | `ecosystem.functions.ts`, `developers.portal.tsx` | `developer_apps`, `webhook_subscriptions` | **PRODUCTION_VERIFIED** |
| **17** | **Commercial Partner** | Register hotel sales leads, track approved demo requests, and monitor commissions | `commercial.functions.ts` | `partner_leads`, `commission_ledger_entries` | **PRODUCTION_VERIFIED** |
| **18** | **Guest User** | Self-service booking lookup, online check-in eligibility, room service dining, and invoices | `guest-portal.server.ts`, `guest.tsx` | `guest_reservations`, `guest_service_requests` | **PRODUCTION_VERIFIED** |
| **19** | **Hotel B Owner** | Second-tenant isolation verification; strictly prohibited from reading Hotel A records | `synthetic-world.server.ts`, `cross-workspace-security.server.ts` | `organizations`, `properties`, `reservations` | **SECURITY_VERIFIED** |
