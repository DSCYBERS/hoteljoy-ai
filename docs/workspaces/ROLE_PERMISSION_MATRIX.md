# AI Hotel OS — Comprehensive Role & Permission Matrix

## 1. Action-Level Permissions Model

| Permission String | Description | Authorized Roles | Tenant & Property Scope |
| :--- | :--- | :--- | :--- |
| `platform.tenant.manage` | Provision hotel organizations and SaaS subscriptions | `super_admin` | Platform Global |
| `platform.support.access.request` | Request time-bounded diagnostic access to customer accounts | `platform_support` | Explicit Owner Grant |
| `reseller.brand.manage` | Configure white-label reseller themes and custom domains | `reseller_owner` | Reseller Organization |
| `hotel.settings.manage` | Manage hotel business settings, properties, and departments | `hotel_owner` | Tenant Organization |
| `hotel.finance.manage` | Configure bank settlement profiles and merchant gateways | `hotel_owner`, `accountant` | Tenant Organization |
| `pms.reservation.read` | View incoming reservations and guest arrival calendars | `hotel_owner`, `general_manager`, `receptionist`, `accountant` | Assigned Properties |
| `pms.checkin.execute` | Verify guest ID, allocate physical rooms, and issue keys | `general_manager`, `receptionist` | Assigned Property |
| `pms.checkout.execute` | Verify folio settlement, execute departure, trigger turnover | `general_manager`, `receptionist` | Assigned Property |
| `ota.mapping.manage` | Map room categories and rate plans to external channels | `hotel_owner`, `general_manager`, `ota_manager` | Assigned Property |
| `revenue.rate.approve` | Approve dynamic pricing changes and rate plans | `hotel_owner`, `general_manager`, `revenue_manager` | Assigned Property |
| `finance.folio.read` | Review guest invoices, tax breakdowns, and cash registers | `hotel_owner`, `general_manager`, `accountant` | Assigned Property |
| `finance.refund.approve` | Authorize customer refunds and payment reversals | `hotel_owner`, `accountant` | Assigned Property |
| `housekeeping.task.update` | Execute cleaning checklists and report room status | `housekeeping`, `general_manager` | Assigned Property |
| `housekeeping.inspect.approve` | Perform supervisor room inspection and approve readiness | `general_manager`, `housekeeping_supervisor` | Assigned Property |
| `maintenance.workorder.manage` | Manage repair tickets, parts consumption, and outages | `maintenance`, `general_manager` | Assigned Property |
| `fnb.order.manage` | Process POS restaurant orders and kitchen display items | `restaurant_staff`, `general_manager` | Assigned Outlet |
| `fnb.roomservice.charge` | Post F&B dining charges directly to guest room folio | `restaurant_staff`, `general_manager` | Assigned Property |
| `workforce.staff.manage` | Assign employee shifts, record attendance, review leave | `hotel_owner`, `general_manager`, `hr_manager` | Tenant Organization |
| `group.portfolio.read` | Compare performance metrics across multi-property group | `hotel_owner`, `group_executive` | Authorized Portfolio |
| `ai.agent.build` | Configure governed AI tools and submit publication drafts | `hotel_owner`, `general_manager`, `ai_builder` | Tenant Organization |
| `developer.app.manage` | Create sandbox API integrations and manage webhooks | `developer` | Developer Sandbox |
| `partner.referral.manage` | Submit sales leads and monitor earned referral commissions | `commercial_partner` | Partner Account |
| `guest.booking.read_own` | Inspect self-owned booking folios and check-in eligibility | `guest` | Own Reservation Only |
