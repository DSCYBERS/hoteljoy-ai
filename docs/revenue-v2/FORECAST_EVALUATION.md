# Revenue Command Center V2 — Demand Forecasting & Backtesting

## 1. Overview
The Forecasting Engine V2 projects future hotel demand, room pickup velocity, and optimal target occupancy across 7-day, 14-day, 30-day, and 90-day time horizons.

---

## 2. Forecasting Methodology

### 2.1 Booking Curves & Lead Time Slices
Demand is tracked as a cumulative booking curve indexed by Days Before Arrival (DBA):
- **DBA 60**: Early planners, wholesale groups, corporate contracts
- **DBA 30**: Leisure advance bookings
- **DBA 14**: Short-haul domestic travelers
- **DBA 7**: High-velocity late bookings
- **DBA 1-0**: Same-day walk-ins and last-minute OTA bookers

### 2.2 Pickup Velocity Model
$$\Delta \text{Pickup}(t, d) = \text{Bookings}(t) - \text{Cancellations}(t)$$
$$\text{Projected Final Occupancy} = \text{Current On-The-Books (OTB)} + \sum_{k=0}^{DBA} \mathbb{E}[\Delta \text{Pickup}(k)] \times (1 - P_{cancel})$$

Where $P_{cancel}$ is the historical segment-specific cancellation probability.

### 2.3 Statistical Uncertainty Bands
- **Lower Bound (P10)**: 10th percentile conservative estimate under low demand / adverse weather / cancellations.
- **Expected Demand (P50)**: Median forecast using seasonal regression.
- **Upper Bound (P90)**: 90th percentile peak scenario for compression dates and local citywide events.

---

## 3. Backtesting & Model Evaluation Metrics
Forecast accuracy is continuously measured using rolling backtests comparing predicted occupancy 14 days out against actual audited night audit occupancy:

1. **Mean Absolute Percentage Error (MAPE)**:
$$\text{MAPE} = \frac{1}{N} \sum_{i=1}^N \left| \frac{\text{Actual}_i - \text{Forecast}_i}{\text{Actual}_i} \right| \times 100$$
- Target: $< 8.5\%$ for 14-day forecasts.

2. **Root Mean Square Error (RMSE)**:
$$\text{RMSE} = \sqrt{\frac{1}{N} \sum_{i=1}^N (\text{Actual}_i - \text{Forecast}_i)^2}$$

### 3.4 Fallback Strategy on Sparse Data
When historical data is $< 30$ days or property is newly opened:
- The system flags `INSUFFICIENT_DATA` mode.
- Confidence intervals widen by $2.5\times$.
- AI recommendations default to conservative property baseline bounds and require human review.
