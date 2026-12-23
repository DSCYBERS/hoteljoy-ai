# Phase 4: Hotel Operations — API Contracts & Specifications

## 1. Overview
All Phase 4 operations endpoints are implemented using strongly typed TanStack Start server functions and REST endpoints under `/api/operations/v1/*`. Requests require authenticated employee or guest access sessions.

---

## 2. Front Desk & Room State Endpoints

### 2.1 `POST /api/operations/frontdesk/check-in`
**Request Payload**:
```json
{
  "reservationId": "uuid",
  "roomId": "uuid",
  "guestVerified": true,
  "keyCardIssued": true,
  "earlyCheckInFeeCents": 0,
  "idempotencyKey": "checkin_res123_456"
}
```
**Response (200 OK)**:
```json
{
  "success": true,
  "reservationId": "uuid",
  "roomId": "uuid",
  "checkInTime": "2026-11-18T14:02:10Z",
  "roomStatus": {
    "occupancy": "OCCUPIED",
    "housekeeping": "CLEAN",
    "serviceability": "IN_SERVICE"
  }
}
```

### 2.2 `POST /api/operations/frontdesk/check-out`
**Request Payload**:
```json
{
  "reservationId": "uuid",
  "forceOverrideUnsettledBalance": false,
  "idempotencyKey": "checkout_res123_789"
}
```

---

## 3. Housekeeping Endpoints
- `GET /api/operations/housekeeping/board`: List live room cleaning states.
- `POST /api/operations/housekeeping/tasks`: Create or assign cleaning/turndown task.
- `POST /api/operations/housekeeping/tasks/:id/inspect`: Supervisor sign-off with checklist score.

---

## 4. Restaurant POS & KDS Endpoints
- `POST /api/operations/pos/orders`: Create POS order with idempotency token.
- `POST /api/operations/pos/orders/:id/room-charge`: Transaction-safe posting to guest folio.
- `GET /api/operations/kitchen/stations/:stationId/orders`: Active KOT queue for station.
- `POST /api/operations/kitchen/items/:itemId/ready`: Mark KOT line ready for pickup.

---

## 5. Guest Experience Portal Endpoints
- `POST /api/guest/session/verify`: Exchange reservation reference & last name for short-lived access token.
- `GET /api/guest/stay`: Return current stay room number, amenities, check-out date.
- `POST /api/guest/room-service/order`: Submit guest in-room dining order.
- `POST /api/guest/requests`: Submit housekeeping or concierge request.
