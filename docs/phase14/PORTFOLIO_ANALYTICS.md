# PHASE 14 — PORTFOLIO ANALYTICS & FAIR HOTEL BENCHMARKING
## Normalized Comparisons, Entity Ownership & Cohort Privacy

### 1. Portfolio Benchmarking Dimensions
Portfolio comparisons evaluate hotel properties across normalized operational dimensions:
- **Property Scale:** Room keys count, suite ratios, meeting space square footage.
- **Service Tier:** Luxury Resort vs Urban Business vs Boutique vs Extended Stay.
- **Operating Model:** Full-Service (F&B + Spa + Banquets) vs Select-Service.
- **Regional Seasonality:** Peak ski/beach season vs shoulder months.

### 2. Guardrails Against Invalid Ranking
- **Insufficient Comparability Warning:** If comparison data lacks minimum comparability (e.g. comparing a 20-room boutique bed & breakfast to a 400-room convention hotel), the engine outputs `INSUFFICIENT_COMPARABILITY` rather than generating misleading rankings.
- **Zero Cross-Tenant Data Leakage:** Raw financial, reservation, and salary data are strictly tenant-isolated. Multi-hotel portfolio aggregation is restricted to sibling properties owned by the same corporate organization.
