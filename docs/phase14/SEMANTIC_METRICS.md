# PHASE 14 — HOSPITALITY SEMANTIC METRICS LAYER
## Canonical KPI Definitions, Formulas & Versioning Lifecycle

### 1. Governed Hospitality KPI Catalog
The Semantic Layer provides unified, versioned metric definitions preventing conflicting spreadsheets across property and executive dashboards:

| Metric ID | Metric Name | Numerator | Denominator | Reporting Grain | Currency Unit |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `metric.occupancy_rate` | Occupancy Rate | Sold Room Nights | Available Room Nights | Daily / Monthly | Percentage (%) |
| `metric.adr` | Average Daily Rate (ADR) | Net Room Revenue | Sold Room Nights | Daily / Monthly | Minor units (e.g. ₹ / $) |
| `metric.revpar` | RevPAR | Net Room Revenue | Available Room Nights | Daily / Monthly | Minor units |
| `metric.goppar` | GOPPAR | Gross Operating Profit (from GL) | Total Available Room Nights | Monthly / Annual | Minor units |
| `metric.lcpor` | Labor Cost Per Occ Room | Approved Department Labor Expense | Sold Room Nights | Monthly | Minor units |
| `metric.fnb_margin` | F&B Operating Margin | F&B Gross Profit | F&B Total Sales | Daily / Monthly | Percentage (%) |
| `metric.direct_booking_pct` | Direct Booking Share | Direct Brand Web/App Bookings | Total Bookings Count | Monthly | Percentage (%) |
| `metric.energy_intensity` | Energy Intensity Index | Total Building kWh | Total Occupied Room Nights | Monthly | $\text{kWh} / \text{Room}$ |

### 2. Metric Lifecycle State Machine
```
[ DRAFT ] ---> [ IN_REVIEW ] ---> [ TESTED ] ---> [ APPROVED ] ---> [ ACTIVE ] ---> [ SUPERSEDED ] ---> [ RETIRED ]
```
- **Historical Reproducibility:** When a formula is superseded (e.g. standardizing out-of-order room treatment in available room nights), historical published board reports retain their historical calculation version unless an explicit restatement is authorized.
