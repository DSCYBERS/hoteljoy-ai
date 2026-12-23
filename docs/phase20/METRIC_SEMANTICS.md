# Phase 20: Global Hospitality Network Intelligence — Metric Semantics & Compatibility

### 1. Reusing Phase 14 Metric Contracts
Phase 20 relies exclusively on certified semantic definitions from Phase 14 to avoid metric divergence:
- `hotel.occupancy`: $\frac{\text{Occupied Rooms}}{\text{Available Rooms - Out of Order Rooms}}$
- `hotel.revenue.adr`: $\frac{\text{Total Room Revenue (Excl. Taxes/Fees)}}{\text{Occupied Rooms}}$
- `hotel.revenue.revpar`: $\text{Occupancy} \times \text{ADR} = \frac{\text{Total Room Revenue}}{\text{Available Rooms}}$
- `hotel.financials.goppar`: $\frac{\text{Gross Operating Profit}}{\text{Available Rooms}}$
- `hotel.workforce.labor_cost_pct`: $\frac{\text{Total Labor Expense}}{\text{Total Operational Revenue}}$
- `hotel.energy.eui`: $\frac{\text{Total Energy (kWh)}}{\text{Available Room Nights}}$

### 2. Strict Aggregation Invariants
1. **No Direct Averaging of Ratios**:
   - $\text{Portfolio Occupancy} \neq \frac{1}{N}\sum \text{Occupancy}_i$.
   - $\text{Portfolio Occupancy} = \frac{\sum \text{Occupied Rooms}_i}{\sum \text{Available Rooms}_i}$.
2. **Currency Standardization**:
   - Financial sums must convert to portfolio base currency (e.g. USD) at the daily close exchange rate published by central treasury, recording the rate conversion timestamp.
3. **Accounting Period Alignment**:
   - Properties operating under 4-4-5 calendars versus standard Gregorian calendar months must apply period adjustment reconciliation before comparison.
