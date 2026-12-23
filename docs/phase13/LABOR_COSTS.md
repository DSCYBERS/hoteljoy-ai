# Labor Cost Intelligence & Budget Variance — Phase 13

### 1. Cost Classification Architecture
Labor expenditures are categorized across distinct operational states:
- `SCHEDULED_COST`: Forecasted cost based on published roster hours and base wage rates.
- `ESTIMATED_COST`: In-flight cost factoring dynamic check-in surges, room clean counts, and real-time attendance.
- `APPROVED_PAYROLL_COST`: Verified cost from approved timesheets, overtime premiums, and statutory allowances.
- `POSTED_GL_EXPENSE`: Final debit posted to General Ledger subledgers in Phase 11 Finance ERP.

### 2. Operational KPIs & Benchmarks
- **Labor Cost per Occupied Room (LCPOR):** Daily housekeeping and front office labor divided by occupied rooms.
- **F&B Labor Ratio:** Kitchen and banquet staffing costs as a percentage of gross F&B revenue.
- **Budget vs Actual Variance:** Percentage variance between planned department labor budget and reconciled timesheet expenses.
- All monetary values are maintained in exact integer minor currency units (cents/paise).
