# AI Hotel OS — Cross-Workspace Events & Outbox Architecture

## 1. Core Cross-Workspace Event Catalog

AI Hotel OS utilizes the `OperationsEventBus` to emit durable, tenant-scoped operational events with correlation IDs and idempotency keys:

1. **EVENT 1 (`ota.reservation_received`)**:
   - Emitter: OTA Channel Manager / Inbound Webhook
   - Receivers: PMS (Reservations Table), Front Desk (Arrivals Queue), Revenue Command Center.
2. **EVENT 2 (`stay.checked_out`)**:
   - Emitter: Front Desk Receptionist
   - Receivers: Housekeeping Service (auto-spawns turnover cleaning task), Room State Engine (marks `DIRTY`).
3. **EVENT 3 (`housekeeping.defect_found`)**:
   - Emitter: Housekeeper Cleaning Staff
   - Receivers: Maintenance Service (spawns work order), Room State Engine (flags `OUT_OF_ORDER` if critical).
4. **EVENT 4 (`room_service.delivered`)**:
   - Emitter: Restaurant POS & Kitchen Display
   - Receivers: Unified Guest Folio (posts line charge with 5% GST), Finance ERP Ledger.
5. **EVENT 5 (`rate.approved`)**:
   - Emitter: Revenue Manager / GM
   - Receivers: Canonical Rate Authority, OTA Outbound ARI Transport.
6. **EVENT 6 (`staff.shift_updated`)**:
   - Emitter: Workforce / HR Manager
   - Receivers: Department Shift Rosters, Access Control System.
7. **EVENT 7 (`subscription.entitlement_changed`)**:
   - Emitter: SaaS Control Plane
   - Receivers: Tenant Feature Gateway, Workspace Navigation.
8. **EVENT 8 (`plugin.installed`)**:
   - Emitter: Hotel Owner / Plugin Installer
   - Receivers: Integration Hardware Adapters, Security Audit Ledger.
9. **EVENT 9 (`ota.sync_degraded`)**:
   - Emitter: Channel Manager
   - Receivers: OTA Manager Console, Customer Reliability Center.
10. **EVENT 10 (`guest.service_requested`)**:
    - Emitter: Guest Portal
    - Receivers: Department Task Inboxes (Front Desk, Housekeeping, Concierge).
