# AI Hotel OS — Demand Intelligence 3.0: Forecasting Methodology

## 1. Two-Component Ensemble Formula

$$\text{Forecast}(t) = \min\left(C_{\text{hotel}}, \text{Baseline}_{\text{PMS}}(t) + \sum_{e \in E(t)} \text{Uplift}(e, t)\right)$$

Where:
- $C_{\text{hotel}}$: Physical sellable inventory ceiling (e.g. 80 rooms).
- $\text{Baseline}_{\text{PMS}}(t)$: Base day-of-week and corporate contract pace.
- $E(t)$: Verified events active on stay date $t$.
- $\text{Uplift}(e, t)$: Incremental room-night capture from event $e$.

## 2. Event Uplift Derivation
$$\text{Uplift}(e, t) = \frac{A_e \times p_{\text{nonlocal}} \times p_{\text{overnight}} \times \left(\frac{\text{ALOS}}{P_{\text{guests}}}\right) \times s_{\text{hotel}}}{D_e}$$

- $A_e$: Total event attendance count.
- $p_{\text{nonlocal}}$: Non-local visitor proportion.
- $p_{\text{overnight}}$: Overnight lodging propensity.
- $\text{ALOS} / P_{\text{guests}}$: Room nights needed per overnight attendee.
- $s_{\text{hotel}}$: Property capture share attenuated by distance.
- $D_e$: Duration of event in days.

## 3. Quantile Uncertainty Intervals
Demand is non-deterministic. We provide three quantile estimates:
- **P10 (Conservative Downside)**: $90\%$ confidence lower floor.
- **P50 (Expected Median)**: Operational baseline for staffing and purchasing.
- **P90 (High-Compression Ceiling)**: Upside ceiling for aggressive dynamic pricing.

## 4. Continuous Calibration Feedback Loop
When post-checkout actual room nights $RN_{\text{actual}}$ are reported:
$$s_{\text{new}} = s_{\text{old}} + \alpha \times \left(\frac{RN_{\text{actual}}}{RN_{\text{predicted}}} - 1\right) \times s_{\text{old}}$$
Using momentum learning rate $\alpha = 0.15$ bounded between $0.5\%$ and $12.0\%$.
