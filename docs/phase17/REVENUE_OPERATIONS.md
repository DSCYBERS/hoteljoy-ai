# Phase 17: Revenue Operations & Commercial Intelligence
## Pipeline Metrics, Accounting Definitions & Forecasting Models

### 1. Strict Distinction of Financial Metrics
Phase 17 adheres to strict SaaS accounting standards (ASC 606 / IFRS 15):

| Metric | Technical Definition | When Recognized |
| :--- | :--- | :--- |
| **Pipeline Value** | Sum of unweighted annual contract value across active pipeline. | When opportunity is created/updated. |
| **Weighted Pipeline** | Pipeline Value multiplied by stage-specific historical win probability. | Model estimate; never reported as GAAP revenue. |
| **Contracted MRR / ARR** | Annualized recurring subscription fees in executed contracts. | Upon `FULLY_EXECUTED` contract status. |
| **Billed Revenue** | Invoices issued to customer per contract billing schedule. | Upon invoice generation by Phase 5/16 billing engine. |
| **Recognized Revenue** | Revenue earned as service is delivered ratably over contract period. | Ratably daily/monthly per ASC 606 rules. |
| **Cash Collected** | Cleared funds received in bank account via Stripe or wire transfer. | Upon payment gateway / bank settlement webhook. |
| **Hotel Operating Revenue**| Guest booking revenue processed by the hotel property itself. | Phase 11 General Ledger; completely separate from SaaS revenue. |

### 2. CAC, Payback & Retention Metrics
- **Customer Acquisition Cost (CAC):** Total sales and marketing expense allocated to a cohort divided by acquired customers.
- **Payback Period:** Months of subscription gross margin required to recover CAC.
- **Net Revenue Retention (NRR):** `(Beginning ARR + Expansion ARR - Churned ARR - Contraction ARR) / Beginning ARR`.
- **Forecast Integrity:** Forecasts must record explicit cutoffs, stage weights, and historical conversion rates. Artificial 100% confidence scores on unexecuted deals are flagged as compliance violations.
