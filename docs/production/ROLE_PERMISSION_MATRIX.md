# AI Hotel OS — Production Role & Action Permission Matrix

## 1. Action-Level Role Permissions

```mermaid
graph TD
    SuperAdmin["super_admin (Rank 100)"] --> HotelOwner["hotel_owner (Rank 80)"]
    HotelOwner --> GeneralManager["general_manager (Rank 60)"]
    GeneralManager --> FrontDesk["receptionist / accountant (Rank 40)"]
    FrontDesk --> Staff["housekeeping / maintenance / restaurant_staff (Rank 20)"]
```

### Permission Mapping Table:
| Permission Name | Authorized Roles | High-Impact Gate | Scoping |
| :--- | :--- | :---: | :--- |
| `platform.tenant.manage` | `super_admin` | $\checkmark$ | Global Platform |
| `platform.support.access.request` | `platform_support` | $\checkmark$ (Owner Approval) | Time-bounded Tenant |
| `hotel.settings.manage` | `hotel_owner` | | Organization |
| `hotel.finance.manage` | `hotel_owner`, `accountant` | $\checkmark$ (MFA Step-Up) | Organization |
| `pms.reservation.read` | `receptionist`, `general_manager`, `hotel_owner`, `accountant` | | Assigned Property |
| `pms.checkin.execute` | `receptionist`, `general_manager` | | Assigned Property |
| `pms.checkout.execute` | `receptionist`, `general_manager` | $\checkmark$ (Folio Settle Gate) | Assigned Property |
| `ota.mapping.manage` | `ota_manager`, `general_manager`, `hotel_owner` | | Assigned Property |
| `revenue.rate.approve` | `revenue_manager`, `general_manager`, `hotel_owner` | $\checkmark$ (Dual Signoff) | Assigned Property |
| `finance.folio.read` | `accountant`, `general_manager`, `hotel_owner` | | Assigned Property |
| `housekeeping.task.update` | `housekeeping`, `general_manager` | | Assigned Property |
| `housekeeping.inspect.approve` | `general_manager`, `housekeeping_supervisor` | $\checkmark$ (Score $\ge 90\%$) | Assigned Property |
| `maintenance.workorder.manage` | `maintenance`, `general_manager` | | Assigned Property |
| `fnb.order.manage` | `restaurant_staff`, `general_manager` | | Assigned Outlet |
| `fnb.roomservice.charge` | `restaurant_staff`, `general_manager` | $\checkmark$ (Active Stay Gate) | Assigned Property |
| `workforce.staff.manage` | `hr_manager`, `general_manager`, `hotel_owner` | | Organization |
| `guest.booking.read_own` | `guest` | | Own Reservation Only |
