# PHASE 14 — ANALYTICS STORAGE ARCHITECTURE
## Reporting Projections, Temporal Semantics & Partitioning Strategy

### 1. Storage Topology
Phase 14 deploys a governed analytics layer designed for high query throughput, reproducible historical snapshots, and strict tenant isolation:
- **Tenant Isolation:** Every reporting projection table enforces `tenant_id` partitioning and row-level security.
- **Reporting Projections:** Pre-aggregated hourly, daily, and monthly rollups (`analytical_snapshots`) preventing heavy aggregate scans on transactional tables.
- **Bi-Temporal Time Dimensions:**
  - `event_time`: When the transaction occurred at the hotel.
  - `property_local_time`: Local timezone adjustment for night-audit day close.
  - `recorded_time`: When the analytical store ingested the event.
  - `data_cutoff`: Snapshot timestamp ensuring report reproducibility.

### 2. Guardrails Against PII & Financial Leakage
- Restricted guest identification documents, credit card numbers (PANs), and staff salary records are **never** copied into general analytics cubes.
- Aggregated cubes retain only anonymous counts, operational durations, and minor-unit financial totals.
