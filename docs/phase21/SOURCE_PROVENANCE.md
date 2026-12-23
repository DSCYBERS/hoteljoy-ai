# Phase 21: Global Hospitality Investment Intelligence — Source Provenance & Assumption Governance

### 1. Document Extraction & Evidence Lineage
When underwriting assumptions are derived from due diligence files (e.g. historical P&L statements, property condition reports), each data point records:
- `documentId`: ID of source file in deal room.
- `version`: Version number of document.
- `pageSection`: Exact page number or section citation.
- `extractionConfidence`: Model extraction confidence score.
- `verifiedBy`: Authorized financial analyst who verified the figure.

### 2. Underwriting Assumption Taxonomy
Every assumption in the financial model is categorized:
- `MARKET_ASSUMPTION`: Market ADR growth, competitive set penetration, supply growth.
- `OPERATING_ASSUMPTION`: Occupancy ramp, departmental expense ratios, GOP margin.
- `FINANCING_ASSUMPTION`: Loan-to-value, interest rate, amortization years, debt fees.
- `CAPEX_ASSUMPTION`: Pre-opening budget, PIP costs, ongoing FF&E reserve percentage (typically 3–5% of gross revenue).
- `EXIT_ASSUMPTION`: Exit capitalization rate, transaction selling costs (typically 1.5–3.0%).

No assumption may be updated without generating a new model revision.
