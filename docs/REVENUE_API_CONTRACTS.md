# AI Hotel OS — Revenue Command Center API Contracts
**Phase 3 — Typed Server Functions & REST Endpoints Specification**

---

## 1. Analytics & Overview Endpoints

### `GET /api/revenue/dashboard`
Fetches high-level executive KPIs, trends, and channel mix for a date window.
- **Headers**: `Authorization: Bearer <token>`, `X-Property-Id: <uuid>`
- **Query Params**:
  - `days`: integer (7, 30, 90, 180; default 30)
- **Response `200 OK`**:
  ```json
  {
    "propertyId": "uuid",
    "days": 30,
    "sellableRooms": 45,
    "kpis": {
      "grossRevenue": 3450000,
      "netRoomContribution": 2980000,
      "adr": 4850,
      "revpar": 3410,
      "occupancyOnTheBooks": 72.4,
      "realizedOccupancy": 70.3,
      "roomNightsSold": 711,
      "bookingPickup7d": 42,
      "cancellationRatePct": 11.2,
      "pendingApprovalsCount": 2,
      "distributionSyncIssuesCount": 0
    },
    "byChannel": [
      { "channel": "Direct website", "bookings": 48, "revenue": 1450000, "commissionPaid": 0, "netRevenue": 1450000 },
      { "channel": "Booking.com", "bookings": 32, "revenue": 1100000, "commissionPaid": 165000, "netRevenue": 935000 }
    ],
    "revenueTrend": [
      { "date": "2026-12-01", "revenue": 115000, "occupancy": 68.0, "adr": 4600 }
    ]
  }
  ```

---

## 2. Demand & Occupancy Forecasting Endpoints

### `GET /api/revenue/forecast`
Fetches forward-looking demand, occupancy predictions, and statistical uncertainty bands.
- **Query Params**:
  - `horizonDays`: integer (7, 14, 30, 60, 90; default 30)
  - `roomTypeId`: uuid (optional)
- **Response `200 OK`**:
  ```json
  {
    "propertyId": "uuid",
    "modelVersion": "ts-prophet-arima-v3.1",
    "forecastGeneratedAt": "2026-11-18T12:00:00Z",
    "dataFreshnessSeconds": 140,
    "backtestMaePct": 3.8,
    "dailyForecasts": [
      {
        "date": "2026-12-01",
        "predictedOccupancyPct": 78.5,
        "uncertaintyLowerPct": 72.0,
        "uncertaintyUpperPct": 84.0,
        "onTheBooksOccupancyPct": 65.0,
        "predictedDemandLevel": "HIGH",
        "bookingPaceIndex": 1.15
      }
    ]
  }
  ```

---

## 3. Dynamic Pricing Recommendations & Simulator

### `POST /api/revenue/recommendations/generate`
Triggers deterministic price calculation against target occupancies and pace deltas.
- **Request Body**:
  ```json
  { "horizonDays": 30, "roomTypeId": "uuid (optional)" }
  ```
- **Response `200 OK`**:
  ```json
  {
    "generatedCount": 14,
    "recommendations": [
      {
        "id": "uuid",
        "roomTypeId": "uuid",
        "roomTypeName": "Deluxe Room",
        "stayDate": "2026-12-15",
        "currentRate": 4500,
        "recommendedRate": 5200,
        "deltaAmount": 700,
        "deltaPct": 15.5,
        "currentOccupancyPct": 84.0,
        "reason": "Occupancy 84% is 9 pts above target; booking pace up +8 vs prior week.",
        "estimatedRevenueUplift": 35000,
        "confidence": "HIGH"
      }
    ]
  }
  ```

### `POST /api/revenue/simulate`
Simulates a candidate rate change against demand elasticity and channel commissions.
- **Request Body**:
  ```json
  {
    "roomTypeId": "uuid",
    "stayDate": "2026-12-25",
    "currentRate": 6000,
    "candidateRate": 7200,
    "assumedOccupancyPct": 75,
    "commissionRatePct": 15
  }
  ```
- **Response `200 OK`**:
  ```json
  {
    "projectedGrossRevenue": 144000,
    "projectedCommission": 21600,
    "projectedNetContribution": 122400,
    "currentNetContribution": 102000,
    "netMarginDelta": 20400,
    "sensitivity": [
      { "rateOffsetPct": -10, "netContribution": 109000 },
      { "rateOffsetPct": 0, "netContribution": 122400 },
      { "rateOffsetPct": +10, "netContribution": 128000 }
    ]
  }
  ```

---

## 4. Pricing Proposals & Approval Endpoints

### `POST /api/revenue/proposals`
Creates a new draft proposal.
- **Request Body**:
  ```json
  {
    "title": "Christmas & New Year Rate Optimization",
    "propertyId": "uuid",
    "rationale": "High holiday demand across domestic OTAs; adjusting base rates.",
    "lines": [
      {
        "roomTypeId": "uuid",
        "ratePlanId": "uuid",
        "startDate": "2026-12-24",
        "endDate": "2026-12-31",
        "currentRate": 6000,
        "proposedRate": 7500,
        "targetRateVersion": 3,
        "targetDistributionScope": "ALL_CHANNELS"
      }
    ]
  }
  ```
- **Response `201 Created`**: Returns created `pricing_proposal` object with status `DRAFT`.

### `POST /api/revenue/proposals/:id/submit`
Submits draft proposal for approval, freezing lines and validating rate versions.

### `POST /api/revenue/proposals/:id/approve`
Approves proposal (requires `revenue_manager` or higher; blocks self-approval).
- **Request Body**:
  ```json
  { "justification": "Reviewed pace and competitor pricing; approved for distribution." }
  ```

### `POST /api/revenue/proposals/:id/execute`
Applies approved rates to the canonical rate engine and queues Phase 2 distribution jobs.
- **Response `200 OK`**:
  ```json
  {
    "executionId": "uuid",
    "status": "APPLIED_TO_PMS",
    "appliedLinesCount": 1,
    "queuedDistributionJobsCount": 4,
    "outboxEventId": "uuid"
  }
  ```
