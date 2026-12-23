# Phase 21: Global Hospitality Investment Intelligence — Scenario & Sensitivity Lab

### 1. Predefined Stress Scenarios
Every investment case tests standard macroeconomic and operational deviations against the frozen Base Case:
1. `BASE_CASE`: Standard underwriting under median market assumptions.
2. `DOWNSIDE`: -10% ADR, -500 bps occupancy, +10% labor cost inflation.
3. `UPSIDE`: +8% ADR, +300 bps occupancy, accelerated ramp-up.
4. `INTEREST_RATE_SHOCK`: +250 bps interest rate increase on floating-rate debt tranches.
5. `RECESSION / DEMAND_SHOCK`: -20% RevPAR in Year 2 with 3-year recovery.
6. `COST_OVERRUN / OPENING_DELAY`: +15% construction cost and 6-month delay in soft opening.
7. `EXIT_CAP_RATE_CHANGE`: +100 bps expansion in terminal capitalization rate.

### 2. Sensitivity Matrices
Calculates 2D parametric grids (e.g. Exit Cap Rate vs. Exit NOI; ADR Growth vs. Construction Cost) showing leveraged IRR and equity multiple across all matrix intersections without executing live changes.
