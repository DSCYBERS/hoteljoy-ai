# AI Fairness, Bias Prevention & Appeals Governance — Phase 13

### 1. Measurable Fairness Metrics
Scheduling algorithms must not optimize purely for minimal labor cost. The system monitors:
- **Undesirable Shift Distribution:** Equitable distribution of night shifts (`23:00 - 07:00`), weekend shifts, and holiday assignments across qualified staff.
- **Overtime Opportunity Equity:** Fair access to overtime premiums across team members without favoritism.
- **Schedule Stability:** Ratio of published schedule amendments and lead-time predictability (minimum 72-hour notice prior to shift commencement).
- **Preference Fulfillment Rate:** Percentage of employee shift preferences respected.

### 2. Human Review & Appeal Pathways
- Any employee affected by an AI-proposed schedule change or disputed attendance calculation can submit an appeal via `/staff/requests`.
- Appeals are routed to HR Operations with guaranteed 48-hour SLA response.
- All optimizer runs record objective weights, solver logs, and human override rates.
