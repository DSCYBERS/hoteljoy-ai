# AI Hotel OS — White-Label Production 3.0: Browser & UI Workflow Verification

## 1. Verified User Journeys

### Journey 1: Hotel Owner First-Time Briefing
- **URL**: `/_authenticated/dashboard/demand` (Experience Mode: `Simple Briefing`)
- **Verified Elements**:
  - Executive 30-day outlook banner answering: *"What could increase my hotel bookings in the next 30 days, why, and what can I do?"*
  - Top 3 Revenue Opportunity cards rendered with what changed, why it matters, room nights delta, and revenue lift estimate.
  - 1-click **"Approve Decision"** updates card state to `Approved & Activated` via server-side mutation.
  - 1-click **"Dismiss"** suppresses card and updates persistent dismissal registry.

### Journey 2: Revenue Manager Pacing & Calendar
- **URL**: `/_authenticated/dashboard/demand` (Experience Mode: `Professional RM`)
- **Verified Elements**:
  - Live KPI cards: Modeled Event Pressure, Observed Hotel Pickup, Search Interest Index, Actionable Proposals.
  - Demand calendar heatmap with day-of-week occupancy trends.
  - 30-day forecast chart with capacity ceiling (80 rooms) and P10/P90 quantile confidence intervals.

### Journey 3: Analyst & What-If Simulator
- **URL**: `/_authenticated/dashboard/demand` (Experience Mode: `Analyst & Simulator`)
- **Verified Elements**:
  - Knowledge Graph explorer with node type filtering and distance-attenuated relationship badges.
  - Interactive sliders: Attendance Swing %, Rate Adjustment %, Capture Multiplier, Minimum Stay toggle.
  - Live side-by-side comparison (Baseline vs. Simulated) and instant Net Revenue Delta recalculation.
