# IPMVP ENERGY MEASUREMENT & VERIFICATION (M&V) SPECIFICATION

### 1. IPMVP Compliance Principles
AI Hotel OS implements the International Performance Measurement and Verification Protocol (IPMVP):
- **Option C (Whole Facility)**: Evaluates overall hotel energy consumption using utility-grade interval meters and submeters.
- **Option B (Retrofit Isolation)**: Evaluates specific systems (e.g., Guest Room Smart Thermostats or Chiller Plant VFD upgrades) via dedicated submetering.

### 2. Multi-Variable Regression Baseline Formulation
Energy baseline consumption is modeled using ordinary least squares (OLS) regression over a pre-intervention baseline period (typically 30–365 days):
$$E_{baseline} = \beta_0 + \beta_1 \cdot CDD + \beta_2 \cdot HDD + \beta_3 \cdot OccupancyRate + \epsilon$$

Where:
- $CDD = \max(0, T_{ambient} - T_{balance\_cooling})$ (Cooling Degree Days)
- $HDD = \max(0, T_{balance\_heating} - T_{ambient})$ (Heating Degree Days)
- $OccupancyRate$ is the fraction of hotel rooms occupied during the reporting interval (from PMS).
- $\beta_0, \beta_1, \beta_2, \beta_3$ are regression coefficients determined from historical baseline data.

### 3. Energy Savings Calculation & Uncertainty Boundaries
For any reporting period:
$$EnergySaved = E_{baseline, adjusted} - E_{actual}$$
$$CostSavings = EnergySaved \times BlendedUtilityRate$$

To prevent exaggerated or fraudulent claims, the framework computes:
- **Coefficient of Determination ($R^2$)**: Must be $\ge 0.75$ for baseline validity.
- **Fractional Savings Uncertainty ($FS_{90}$)**: At a 90% confidence level:
$$FS_{90} = 1.645 \cdot \frac{SE}{\sqrt{N}} \cdot \frac{1}{Savings}$$
- If uncertainty exceeds 25%, the system tags the savings report with `HIGH_UNCERTAINTY_FLAG`.
