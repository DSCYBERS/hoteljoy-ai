# Revenue Command Center V2 — API Contracts & Specifications

## 1. Overview
All Revenue Command Center endpoints are available via strongly-typed TanStack Start server functions and REST API routes under `/api/revenue/v2/*`. Every request requires an authenticated session and property authorization.

---

## 2. API Endpoints Summary

| Method | Endpoint | Description | Auth Roles |
|---|---|---|---|
| `GET` | `/api/revenue/v2/metrics` | Portfolio & property KPI overview | All Staff |
| `GET` | `/api/revenue/v2/forecasting` | 7-90 day demand forecasts & pickup curves | Revenue Analyst+ |
| `GET` | `/api/revenue/v2/opportunities` | Evaluates 14 revenue opportunity categories | Revenue Analyst+ |
| `POST` | `/api/revenue/v2/simulator` | What-if pricing simulation matrix | Revenue Analyst+ |
| `POST` | `/api/revenue/v2/proposals` | Draft or submit multi-line rate proposal | Revenue Analyst+ |
| `GET` | `/api/revenue/v2/proposals` | List proposals with status/risk filters | All Staff |
| `POST` | `/api/revenue/v2/proposals/:id/review` | Approve, reject, or request changes | Revenue Manager+ |
| `POST` | `/api/revenue/v2/proposals/:id/execute` | Transactional rate execution & OTA dispatch | General Manager / Admin |
| `GET` | `/api/revenue/v2/incidents` | List OTA sync errors & stale rate alerts | Operations / Admin |
| `POST` | `/api/revenue/v2/incidents/:id/retry` | Manual or scheduled retry of sync job | Operations / Admin |
| `POST` | `/api/revenue/v2/agent/chat` | AI Revenue Copilot V2 interaction | Revenue Analyst+ |
| `GET` | `/api/revenue/v2/events` | Server-Sent Events (SSE) live stream | Authenticated |

---

## 3. Detailed Request & Response Schemas

### 3.1 `GET /api/revenue/v2/metrics`
**Query Parameters**:
- `propertyId` (string, optional)
- `startDate` (ISO 8601 date, e.g. `2026-12-01`)
- `endDate` (ISO 8601 date, e.g. `2026-12-31`)

**Response Payload**:
```json
{
  "propertyId": "prop_01",
  "dataFreshness": {
    "status": "FRESH",
    "lastSyncedAt": "2026-11-18T12:00:00Z",
    "lagSeconds": 14
  },
  "summary": {
    "totalInventory": 120,
    "sellableInventory": 118,
    "outOfServiceRooms": 2,
    "outOfOrderRooms": 3,
    "paidOccupiedRooms": 94,
    "complimentaryRooms": 2,
    "houseUseRooms": 1,
    "occupancyRate": 82.20,
    "adr": 185.50,
    "revpar": 152.48,
    "trevpar": 218.30,
    "netRevpar": 134.18,
    "currency": "USD"
  }
}
```

### 3.2 `POST /api/revenue/v2/proposals`
**Request Payload**:
```json
{
  "propertyId": "prop_01",
  "title": "Dec Weekend Peak Adjustments",
  "justification": "Pace ahead of last year by 24% for holiday weekends",
  "lines": [
    {
      "roomTypeId": "rt_deluxe_king",
      "startDate": "2026-12-18",
      "endDate": "2026-12-20",
      "currentRate": 220.00,
      "proposedRate": 255.00,
      "channels": ["DIRECT", "BOOKING_COM", "EXPEDIA"]
    }
  ]
}
```

**Response Payload**:
```json
{
  "proposalId": "prop_v2_987123",
  "status": "READY_FOR_REVIEW",
  "riskClassification": {
    "tier": "MEDIUM",
    "score": 42,
    "reasons": ["Price delta +15.9% within bounds", "High historical demand date"]
  },
  "requiredApprovals": 1,
  "createdAt": "2026-11-18T12:05:00Z"
}
```

---

## 4. Error Code Taxonomy
- `ERR_TENANT_FORBIDDEN`: User has no access to the requested property.
- `ERR_SELF_APPROVAL_PROHIBITED`: The creator cannot approve their own proposal.
- `ERR_INSUFFICIENT_ROLE_RANK`: Role hierarchy rank is below requirement (min 60 for Manager, 80 for Admin).
- `ERR_RATE_VERSION_CONFLICT`: Base rate changed concurrently; proposal must be refreshed.
- `ERR_RATE_BOUNDS_VIOLATION`: Proposed rate falls below established floor or above ceiling.
- `ERR_IDEMPOTENCY_REPLAY`: Request with this idempotency key already processed.
