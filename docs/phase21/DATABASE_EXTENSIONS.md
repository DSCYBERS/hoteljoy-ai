# Phase 21: Global Hospitality Investment Intelligence — Database Schema Extensions

### 1. Dedicated Relational Tables
Phase 21 introduces 12 relational tables in PostgreSQL / Supabase, leaving canonical operating tables untouched:

1. `investment_opportunities`: Acquisition, development, renovation, and management leads.
2. `investment_deals`: Active deal instances, legal entity structures, deal stage, and target pricing.
3. `investment_data_rooms`: Secure document containers with NDA status and access rules.
4. `deal_documents`: Cryptographically hashed documents, versions, and extraction metadata.
5. `due_diligence_items`: Workstream checklists, reviewers, findings, and blocker flags.
6. `investment_models`: Versioned underwriting models, holding periods, and discount policies.
7. `investment_assumptions`: Individual operational, financing, capex, and exit parameters.
8. `investment_cash_flows`: Dated cash flow line items (operating, debt, capex, distributions).
9. `investment_scenarios`: Stress-tested scenario runs (downside, rate shock, overrun).
10. `investment_committee_memos`: Decision memoranda, SHA-256 digests, and voting history.
11. `capital_allocation_plans`: Constrained portfolio capital optimization plans and allocations.
12. `asset_performance_observations`: Post-closing actuals vs underwritten variance logs.
