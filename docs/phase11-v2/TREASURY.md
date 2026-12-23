# Phase 11 V2: Treasury & 13-Week Cash Flow Engine

### Architecture
The 13-Week Cash Flow Engine models granular weekly liquidity projections across property and consolidated enterprise portfolios.

### Inflow / Outflow Categorization
1. **CONFIRMED (High Confidence / 95-100%):**
   - Inflows: Settled bank balances, guaranteed PMS advance bookings with non-refundable deposits, direct debit agreements.
   - Outflows: Executed payroll runs, scheduled debt service (interest & principal), committed utility direct debits.

2. **SCHEDULED (Medium-High Confidence / 80-90%):**
   - Inflows: Corporate Direct Bill accounts with approved credit limits and defined payment terms (e.g. Net 30), OTA virtual card release dates.
   - Outflows: Approved AP vendor invoices with matching POs scheduled for upcoming payment batches.

3. **ESTIMATED (Variable Confidence / 60-75%):**
   - Inflows: Unconstrained demand revenue forecast based on hotel pick-up trends and seasonality.
   - Outflows: Variable operating expenses (hourly labor, perishable food supplies) scaled by forecasted occupancy.

### Key Liquidity Indicators
- **Minimum Cash Point (MCP):** The lowest projected closing cash balance across the 13-week horizon.
- **Liquidity Headroom:** Difference between the Minimum Cash Point and the property's mandated Minimum Operating Reserve.
- **Deficit Alert:** If projected cash falls below the reserve threshold in any week, an automated Treasury Alert is raised with actionable remedies (e.g., accelerate corporate collections, draw on working capital line, defer discretionary Capex).
