# AI Hotel OS — Frontend to Backend Traceability Matrix

## 1. Traceability Trace

| Workspace UI Action | Frontend Component | Server Function / API | Domain Service | Database Mutation | Emitted Domain Event |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **Check-in Guest** | `src/routes/_authenticated/reservations.tsx` | `processGuestCheckIn` | `FrontDeskService.processCheckIn` | `UPDATE rooms SET occupancy = 'OCCUPIED'`, `UPDATE reservations SET status = 'checked_in'` | `stay.checked_in` |
| **Check-out Guest** | `src/routes/_authenticated/reservations.tsx` | `processGuestCheckOut` | `FrontDeskService.processCheckOut` | `UPDATE rooms SET occupancy = 'VACANT', housekeeping = 'DIRTY'`, `UPDATE reservations SET status = 'checked_out'` | `stay.checked_out`, `room.housekeeping_required` |
| **Complete Cleaning** | `src/routes/_authenticated/housekeeping.tsx` | `completeCleaningTask` | `HousekeepingService.completeCleaningTask` | `UPDATE housekeeping_tasks SET status = 'COMPLETED'`, `UPDATE rooms SET housekeeping = 'CLEAN'` | `housekeeping.task_completed` |
| **Supervisor Inspection** | `src/routes/_authenticated/housekeeping.tsx` | `performRoomInspection` | `HousekeepingService.performSupervisorInspection` | `UPDATE housekeeping_tasks SET status = 'INSPECTED'`, `UPDATE rooms SET housekeeping = 'INSPECTED'` | `housekeeping.inspection_passed` |
| **F&B Room Service** | `src/routes/_authenticated/dashboard.operations.tsx` | `createPosOrder` | `RestaurantPosService.createOrder` | `INSERT INTO pos_orders`, `INSERT INTO folio_line_items` | `pos.order_created`, `folio.charge_posted` |
| **Rate Plan Approval** | `src/routes/_authenticated/dashboard.revenue.approvals.tsx` | `approveRateChange` | `RevenueService.approveProposal` | `UPDATE rate_plans SET base_rate = ?`, `INSERT INTO ota_ari_jobs` | `rate.approved`, `ota.ari_queued` |
| **Report Maintenance Fault** | `src/routes/_authenticated/maintenance.tsx` | `createMaintenanceTicket` | `MaintenanceService.createTicket` | `INSERT INTO maintenance_tickets`, `UPDATE rooms SET serviceability = 'OUT_OF_ORDER'` | `maintenance.ticket_created`, `room.out_of_service` |
| **Update Bank Account** | `src/routes/_authenticated/settings.gst.tsx` | `executeBankChange` | `PaymentAndBankFraudService.executeBankChange` | `UPDATE hotel_banking_profiles SET masked_account_number = ?` | `bank.account_modified` |
