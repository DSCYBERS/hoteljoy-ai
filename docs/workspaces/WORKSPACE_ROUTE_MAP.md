# AI Hotel OS — Workspace Route Map & Navigation Architecture

## 1. Route to Workspace Mapping

| Workspace Role | Primary Route | Key Secondary Routes | Navigation Access Rule |
| :--- | :--- | :--- | :--- |
| **Platform Operator** | `/platform/operations` | `/saas/tenants`, `/platform/assurance`, `/platform/marketplace` | `super_admin` |
| **Platform Support** | `/platform/support` | `/platform/trust-portal`, `/audit-logs` | `super_admin`, `platform_support` |
| **White-Label Reseller** | `/saas/white-label` | `/platform/commercial/partners`, `/saas/tenants` | `reseller_owner`, `super_admin` |
| **Hotel Owner** | `/setup` | `/settings`, `/settings/gst`, `/reports`, `/staff` | `hotel_owner`, `super_admin` |
| **General Manager** | `/dashboard/operations` | `/rooms`, `/reservations`, `/staff`, `/dashboard/revenue` | `general_manager`, `hotel_owner` |
| **Receptionist** | `/reservations` | `/rooms`, `/guests`, `/billing/invoices` | `receptionist`, `general_manager` |
| **OTA Manager** | `/ota` | `/ota/rates`, `/ota/inventory`, `/ota/connect`, `/ota/analytics` | `general_manager`, `hotel_owner` |
| **Revenue Manager** | `/dashboard/revenue` | `/dashboard/revenue/approvals`, `/dashboard/revenue/forecasting` | `general_manager`, `hotel_owner` |
| **Finance Manager** | `/billing/invoices` | `/dashboard/finance`, `/dashboard/finance-v2`, `/settings/gst` | `accountant`, `hotel_owner` |
| **Housekeeping Staff** | `/housekeeping` | `/rooms` | `housekeeping`, `general_manager` |
| **Maintenance Tech** | `/maintenance` | `/assets` | `maintenance`, `general_manager` |
| **F&B Manager** | `/dashboard/operations` | `/pos`, `/kitchen` | `restaurant_staff`, `general_manager` |
| **Workforce Manager** | `/staff` | `/staff/roles`, `/dashboard/workforce` | `general_manager`, `hotel_owner` |
| **Group Executive** | `/executive` | `/dashboard/corporate`, `/network/overview` | `hotel_owner`, `super_admin` |
| **AI Builder** | `/ai/studio` | `/dashboard/ai-agents`, `/ai-manager` | `general_manager`, `hotel_owner` |
| **Developer User** | `/developers/portal` | `/dashboard/apps` | `developer`, `super_admin` |
| **Commercial Partner** | `/platform/commercial` | `/platform/commercial/partners` | `partner`, `super_admin` |
| **Guest User** | `/guest` | `/guest/v2`, `/book` | `guest` |
| **Hotel B Owner** | `/setup` | `/dashboard/operations` | `hotel_owner` (Scoped to Org B) |
