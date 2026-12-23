# AI Hotel OS — Demand Intelligence 3.0: Three Experience Modes

## 1. Overview
Hospitality operators span multiple personas: general managers needing executive summaries, revenue managers managing calendar pace, and quantitative analysts running scenario simulations. Demand Intelligence 3.0 delivers three dedicated experience modes accessible from the top navigation bar:

```
[🌟 Simple Executive Briefing]  [💼 Professional RM & Calendar]  [🔬 Analyst & Simulator]
```

## 2. Mode 1: Simple Executive Briefing
- **Primary Goal**: Answer *"What could increase my hotel bookings in the next 30 days, why, and what can I do?"* in under 60 seconds.
- **Components**:
  - Executive 30-Day Outlook Banner with Horizon Peak Occupancy, Highest Demand Stay Date, and Net Incremental Potential.
  - Top 3 High-Impact Revenue Opportunity Cards.
  - Key Operational & Pacing Risk Cards.
  - One-Click **"Approve Decision"** (green button activating proposal) and **"Dismiss"** actions.

## 3. Mode 2: Professional RM & Calendar
- **Primary Goal**: Deep operational revenue management.
- **Components**:
  - 4 Real-time KPI Highlights (Modeled Event Pressure, Observed Hotel Pickup PMS, Search Interest Index, Pending Actionable Proposals).
  - Demand Calendar Heatmap with Day-of-Week patterns.
  - 30-Day Daily Booking Forecast chart with Capacity Limits (80 rooms) and P10/P90 quantile confidence bands.
  - City & Regional Radar explorer comparing multiple markets.
  - Corroborated Event Catchment explorer with modal details.

## 4. Mode 3: Analyst & Event-to-Revenue Simulator
- **Primary Goal**: Quantitative research, scenario modeling, and graph inspection.
- **Components**:
  - **Travel Knowledge Graph Explorer**: Filter nodes by entity type, search entities, inspect relationship links (`HOSTED_AT`, `LOCATED_IN`, `AFFECTS_CATCHMENT`, `INFLUENCES_STAY_DATE`, `DRAWS_AUDIENCE`, `TRIGGERS_ACTION`) and distance-attenuated weights.
  - **Machine Learning Benchmark**: Real-time display of WAPE (6.4%), MAE (3.8 rooms), and Forecast Bias (+0.2 rooms/day).
  - **Interactive What-If Scenario Simulator**: Sliders for Attendance Swing %, Rate Adjustment %, Capture Multiplier, and Minimum Stay Toggle with instant recalculation of Net Revenue Delta and Risk Tier categorization.
