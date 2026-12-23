# AI HOTEL OS — Demand Radar Forecasting Methodology

**Engine Component:** `DemandForecastEngine` (`src/lib/demand/forecast-engine.server.ts`)

---

## 1. Dual-Model Architecture

Demand forecasting is split into two interconnected models to prevent spurious correlation:

```mermaid
flowchart LR
  subgraph Model_A["Model A: Baseline Booking Demand"]
    PMS["PMS Historic Room Nights"]
    OTB["On-The-Books Pace"]
    DOW["Day-of-Week Seasonality"]
    D_Base["D_baseline Forecast"]
    PMS --> D_Base
    OTB --> D_Base
    DOW --> D_Base
  end

  subgraph Model_B["Model B: External Event Uplift"]
    Ev["Verified Event Attendance (A)"]
    Geo["Catchment Distance (d)"]
    Aud["Nonlocal & Overnight Mix"]
    D_Event["ΔD_events Uplift"]
    Ev --> D_Event
    Geo --> D_Event
    Aud --> D_Event
  end

  subgraph Ensemble["Final Capacity-Constrained Forecast"]
    Sum["Total Demand = D_base + ΔD_events"]
    Cap["Sellable Rooms Cap (80)"]
    Final["Final Occupancy + Unmet Demand"]
    D_Base --> Sum
    D_Event --> Sum
    Sum --> Cap
    Cap --> Final
  end
```

### Model A: Baseline Demand
$$D_{\text{baseline}}(t) = f(\text{HistoricalOccupancy}, \text{OTB}(t), \text{DayOfWeek}(t))$$

### Model B: Event Uplift Formula
$$\Delta D_{\text{events}} \approx A \times p_{\text{nonlocal}} \times p_{\text{overnight}} \times \frac{L}{P} \times s_{\text{hotel}}$$

Where:
- $A$ = Published attendance or licensed predicted count
- $p_{\text{nonlocal}}$ = Percentage of out-of-town travelers
- $p_{\text{overnight}}$ = Propensity of nonlocal travelers requiring overnight stay
- $L$ = Average length of stay (ALOS)
- $P$ = People per room
- $s_{\text{hotel}}$ = Hotel's distance-attenuated capture share of city accommodation demand

### Capacity Constraints
$$D_{\text{occupied}}(t) = \min(\text{SellableRooms}, D_{\text{baseline}}(t) + \Delta D_{\text{events}}(t))$$
$$\text{UnmetDemand}(t) = \max(0, D_{\text{baseline}}(t) + \Delta D_{\text{events}}(t) - \text{SellableRooms})$$

---

## 2. Quantile Confidence Intervals

For every date $t$, the engine computes:
- **P10 (Conservative Lower Bound):** Lower limit of demand under adverse weather or poor transit.
- **P50 (Median Most Likely):** Expected occupancy.
- **P90 (Upper Compression Ceiling):** High-demand surge scenario where late-booking rate premiums apply.

---

## 3. Automated Feedback Loop (Self-Calibration)

When an event concludes, the engine executes `calibrateFeedbackLoop`:
$$\text{ratio} = \frac{\text{ObservedActualRoomNights}}{\text{PredictedRoomNights}}$$
$$s_{\text{new}} = s_{\text{current}} + (\text{ratio} - 1) \times \alpha \times s_{\text{current}}$$
Where $\alpha = 0.15$ is the conservative learning rate, preventing overfitting while personalizing capture shares for individual properties over time.
