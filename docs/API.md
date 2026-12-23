# AI Hotel OS — REST API Specification (v1)

## 1. Global Conventions

- **Protocol**: HTTPS only.
- **Base URI**: `/api/v1`
- **Data Format**: `Content-Type: application/json`
- **Authentication**: `Authorization: Bearer <JWT_TOKEN>` (issued by Supabase Auth / Platform Auth).
- **Tenant Context**: All property-scoped endpoints require the header:
  `X-Property-Id: <UUID>`
  The backend verifies that the authenticated user possesses an active membership and role in that property.
- **Idempotency**: All booking creations, charge postings, and financial payments accept:
  `Idempotency-Key: <UUID_OR_STRING>`
  Retried requests with identical keys return the original cached response without repeating side effects.

### Standard Response Envelope
```json
{
  "success": true,
  "data": { ... },
  "meta": {
    "timestamp": "2026-11-18T16:45:00.000Z",
    "requestId": "req_8f1b2c3d"
  }
}
```

### Standard Error Response Envelope
```json
{
  "success": false,
  "error": {
    "code": "OVERBOOKING_PREVENTED",
    "message": "No inventory available for room type Deluxe between 2026-12-01 and 2026-12-03.",
    "details": [
      { "date": "2026-12-02", "available": 0, "requested": 1 }
    ]
  },
  "meta": {
    "timestamp": "2026-11-18T16:45:00.000Z",
    "requestId": "req_8f1b2c3d"
  }
}
```

---

## 2. Endpoint Index

### 2.1 Authentication & Property Context
- `POST /api/v1/auth/login` — Authenticate staff with email & password.
- `GET  /api/v1/auth/me` — Return profile, global roles, and available property memberships.
- `POST /api/v1/auth/switch-property` — Set active property context cookie/token.
- `POST /api/v1/auth/logout` — Revoke active token/session.

### 2.2 Platform Administration (Super Admin)
- `GET  /api/v1/admin/organizations` — List all organizations and tenant status.
- `POST /api/v1/admin/organizations` — Create and bootstrap a new hotel organization.
- `PATCH/api/v1/admin/organizations/:id/status` — Activate or suspend an organization.
- `GET  /api/v1/admin/audit-logs` — Query global audit events across tenants.

### 2.3 Hotel Onboarding & Settings
- `POST /api/v1/properties/onboard` — Transactional multi-step onboarding wizard submission.
- `GET  /api/v1/properties/:id/settings` — Get hotel policies, timezone, check-in rules, tax config.
- `PUT  /api/v1/properties/:id/settings` — Update hotel policies and settings.

### 2.4 Rooms & Inventory
- `GET  /api/v1/properties/:id/room-types` — List room types with base occupancy and rates.
- `POST /api/v1/properties/:id/room-types` — Create room type with amenities and rate plan.
- `GET  /api/v1/properties/:id/rooms` — List physical rooms with status and cleanliness state.
- `POST /api/v1/properties/:id/rooms` — Create physical room (enforcing unique room number).
- `GET  /api/v1/properties/:id/inventory/calendar` — Nightly availability matrix (total, booked, blocked).
- `POST /api/v1/properties/:id/inventory/blocks` — Create maintenance/out-of-order inventory block.

### 2.5 Front Desk Operations
- `GET  /api/v1/properties/:id/front-desk/arrivals` — Guests arriving today with room readiness status.
- `GET  /api/v1/properties/:id/front-desk/departures` — Guests departing today with folio balance status.
- `GET  /api/v1/properties/:id/front-desk/room-rack` — Live room rack (occupied, dirty, clean, inspected).
- `POST /api/v1/properties/:id/front-desk/check-in` — Execute check-in: assign room, verify clean state, transition status to `CHECKED_IN`.
- `POST /api/v1/properties/:id/front-desk/check-out` — Execute check-out: verify zero balance, trigger housekeeping task, transition to `CHECKED_OUT`.
- `POST /api/v1/properties/:id/front-desk/room-transfer` — Move in-house guest to another physical room.

### 2.6 Central Reservation System (CRS) & Direct Booking
- `POST /api/v1/properties/:id/reservations` — Staff creates reservation from desk or phone.
- `GET  /api/v1/properties/:id/reservations/:id` — Full reservation details, stay history, guest folio.
- `PATCH/api/v1/properties/:id/reservations/:id/cancel` — Cancel booking with cancellation policy fee calculation.
- `GET  /api/v1/public/properties/:slug/availability` — Public direct booking engine search (dates, adults, room rates).
- `POST /api/v1/public/properties/:slug/book` — Direct booking submission with inventory lock and idempotency.

### 2.7 Housekeeping & Maintenance
- `GET  /api/v1/properties/:id/housekeeping/tasks` — List cleaning tasks filtered by status and staff assignee.
- `POST /api/v1/properties/:id/housekeeping/tasks` — Manually create or auto-dispatch cleaning task.
- `PATCH/api/v1/properties/:id/housekeeping/rooms/:id/status` — Update cleanliness (`CLEAN`, `DIRTY`, `INSPECTED`).
- `POST /api/v1/properties/:id/maintenance/tickets` — Create maintenance repair ticket with urgency level.

### 2.8 Billing, Folios & Invoicing
- `GET  /api/v1/properties/:id/folios/:id` — Guest folio with line items, room charges, payments, and balance.
- `POST /api/v1/properties/:id/folios/:id/charges` — Post authorized charge (F&B, room service, laundry) with tax.
- `POST /api/v1/properties/:id/folios/:id/payments` — Record payment (Cash, Card, UPI, Bank Transfer).
- `POST /api/v1/properties/:id/folios/:id/invoice` — Finalize and seal GST invoice; generate downloadable PDF.

### 2.9 Analytics & Reports
- `GET  /api/v1/properties/:id/reports/kpis` — Real-time Occupancy %, ADR, RevPAR, and total revenue.
- `GET  /api/v1/properties/:id/reports/daily-revenue` — Breakdown of room revenue vs taxes vs extra services.
- `GET  /api/v1/properties/:id/reports/export-csv` — Stream CSV export for accounting and audit reconciliation.

### 2.10 OTA Channel Adapter Foundation
- `GET  /api/v1/properties/:id/ota/channels` — List channel connection statuses (`DISCONNECTED`, `SANDBOX`, `LIVE`).
- `POST /api/v1/properties/:id/ota/channels/:channel/test-sync` — Trigger test availability push on sandbox channel.
- `POST /api/v1/public/ota/webhook/:channel` — Secure webhook endpoint for incoming external reservation delivery.
