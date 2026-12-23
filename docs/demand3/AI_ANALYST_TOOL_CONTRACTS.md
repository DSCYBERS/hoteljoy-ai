# AI Hotel OS — Demand Intelligence 3.0: AI Analyst Tool Contracts

## 1. Overview
The `AiDemandAnalystService` provides natural language grounded answers to hotelier inquiries. It never hallucinates attendance or pricing and strictly cites corroborated source URLs and knowledge graph facts.

## 2. Server Function Contracts

### `queryAiDemandAnalystFn`
- **Method**: `POST`
- **Inputs**:
  - `query`: string (user question, e.g. *"Why is demand rising in Ahmedabad?"*)
  - `propertyId`: string (defaults to authorized property)
  - `cityId`: string (market filter)
- **Output**:
  - `groundedAnswer`: Formatted response with facts and markdown.
  - `verifiedCitations`: Array of `{ sourceName, url, confidenceScore }`.
  - `contributingEvents`: Array of matching verified events.
  - `pricingImplications`: Clear recommendations for rate and stay rules.

### `getDemandBriefingData`
- **Method**: `GET`
- **Inputs**: `{ propertyId, propertyName, cityId }`
- **Output**:
  - `briefing`: Executive daily briefing with Top 3 Opportunities and Key Risks answering *"What could increase my hotel bookings in the next 30 days, why, and what can I do?"*.

### `getTravelKnowledgeGraphData`
- **Method**: `GET`
- **Inputs**: `{ propertyId, propertyName, cityId, hotelLat, hotelLon }`
- **Output**:
  - `graph`: Nodes array (`HOTEL`, `CITY`, `VENUE`, `EVENT`, `STAY_DATE`, `AUDIENCE_SEGMENT`, `RECOMMENDATION`) and Edges array with relationship labels and normalized weights.

### `runEventRevenueSimulationFn`
- **Method**: `POST`
- **Inputs**: `{ propertyId, stayDate, totalRooms, baseRateCents, attendanceSwingPct, rateAdjustmentPct, captureShareMultiplier, enforceMinStay }`
- **Output**:
  - `result`: Baseline vs Simulated metrics, Deltas (+/- Room Nights, +/- ADR, +/- Revenue, % Lift), Unmet Demand Spillover, Risk Tier (`CONSERVATIVE`, `BALANCED`, `AGGRESSIVE`, `DILUTION_RISK`), and Quantile Projections (P10/P50/P90).
