# FINANCIAL AI SUPERVISOR & PROFIT INTELLIGENCE SPECIFICATION

### 1. Financial AI Roles & Capabilities
Phase 11 deploys specialized advisory AI agents:
1. **HotelFinanceSupervisor**: Evaluates overall financial health, GOPPAR trends, and working capital ratios.
2. **AccountingAnomalyAgent**: Detects suspicious double-invoices, split purchase orders below approval thresholds, and unusual period-end adjustments.
3. **CashFlowForecastAgent**: Projects 30/60/90-day cash positions based on confirmed reservations, AR aging, and AP payment schedules.
4. **DepartmentProfitAnalyst**: Dissects departmental contribution margins and pinpoints F&B food-waste cost creep.

### 2. Strict AI Safety Boundaries (P0 Invariant)
The AI Supervisor is strictly an **Advisory System**.
- **PROHIBITED ACTIONS (Hard-coded Safety Kernel)**:
  - ❌ AI cannot post journal entries autonomously.
  - ❌ AI cannot modify bank accounts or routing details.
  - ❌ AI cannot approve purchase orders or supplier invoices.
  - ❌ AI cannot execute bank transfers or issue refunds.
  - ❌ AI cannot alter accounting policies or unlock closed periods.
  - ❌ AI cannot modify tax calculations or file statutory returns.
- Attempting any of the above via AI prompts returns `SECURITY_ALERT_AI_FINANCIAL_MUTATION_PROHIBITED`.
