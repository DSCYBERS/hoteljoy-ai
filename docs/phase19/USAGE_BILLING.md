# Phase 19: AI Usage Metering & Commerce Reconciliation
## Exact Integer Arithmetic, Quota Guardrails & Partner Revenue Splits

### 1. Multi-Tier Accounting Separation

The financial engine maintains strict separation between operational streams:
1. `HOTEL_GUEST_REVENUE`: Folios, room charges, POS (untouched by marketplace agents).
2. `PLATFORM_SAAS_REVENUE`: Core AI Hotel OS property subscriptions (Phase 5/17).
3. `AGENT_SUBSCRIPTION_CHARGE`: Billed to hotel for paid marketplace agents (monthly flat or per-room).
4. `AI_PROVIDER_COST`: Token expenditure incurred across model providers (Gemini, Claude, OpenAI).
5. `DEVELOPER_REVENUE_SHARE`: 80% net disbursement to verified agent publishers.

---

### 2. Minor Currency Unit Precision

All metering, fees, and disbursements use exact integer minor units (cents):
- $50.00 / month = `5000` minor units.
- Platform fee (20%) = `1000` minor units.
- Net developer payable (80%) = `4000` minor units.

Floating-point numbers are prohibited in financial and usage calculations.
