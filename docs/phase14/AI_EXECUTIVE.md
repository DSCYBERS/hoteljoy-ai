# PHASE 14 — AI EXECUTIVE ANALYST & DECISION INTELLIGENCE
## Grounded Natural Language Queries, Explainable Breakdowns & Guardrails

### 1. Grounded Executive Query Pipeline
When an executive asks a business question (e.g. *"Why did Hotel A's GOP decrease even though its occupancy increased?"*):
```
[ Executive Query ]
         |
         v
[ Authentication & Tenant/Property Scope Resolution ]
         |
         v
[ Semantic KPI Query: Occupancy, ADR, GOP, RevPAR, Labor Expense, F&B Costs ]
         |
         v
[ Compare Period (e.g. Sept 2026 vs Sept 2025) ]
         |
         v
[ Quantitative Factor Decomposition ]
 - Occupancy: +5.2% (+₹18,00,000 Room Revenue)
 - F&B Cost of Sales: +12.4% (-₹9,50,000 Margin)
 - Workforce Overtime Surge: +28.0% (-₹14,20,000 Labor Expense)
 - OTA Commission Rate Hike: +3.0% (-₹4,80,000 Distribution Cost)
 - Net GOP Impact: -₹10,50,000 (-4.1%)
         |
         v
[ Evidence-Backed Explanation with Source References & Data Cutoff ]
```

### 2. Output Classifications & Guardrails
- Every AI response separates **`VERIFIED_FACT`**, **`CALCULATED_METRIC`**, **`MODEL_PREDICTION`**, and **`SCENARIO_SIMULATION`**.
- Prohibited from executing raw, unconstrained SQL queries against production database tables.
- If data is missing or incomplete, the analyst outputs `INSUFFICIENT_EVIDENCE` rather than fabricating explanations.
