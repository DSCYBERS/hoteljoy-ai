# PHASE 14 — TEST MATRIX & ACCEPTANCE CRITERIA
## Verification Strategy across 12 Domain Groups (80 Scenarios)

### Domain Groups:
1. **Data Fabric & Contracts (Scenarios 01–10):** Dataset registration, schema validation, ingestion idempotency, cursor recovery, out-of-order handling, temporal business dates.
2. **Semantic Metrics Layer (Scenarios 11–20):** Occupancy, ADR, RevPAR, GOPPAR (from General Ledger), LCPOR, formula lifecycle versioning, missing data alerts.
3. **Data Quality Engine (Scenarios 21–30):** Freshness SLAs, duplicate detection, completeness checks, trial balance reconciliation, degraded dashboard impact flags.
4. **Data Lineage Engine (Scenarios 31–35):** OpenLineage conventions, dataset -> job -> metric -> dashboard -> decision traceability.
5. **Cross-System Reconciliation (Scenarios 36–40):** PMS room nights vs reporting projection, POS sales vs GL revenue recognition, energy meter totals.
6. **Portfolio Benchmarking (Scenarios 41–45):** Normalized comparisons, comparability thresholds, zero cross-tenant raw sharing.
7. **AI Executive Analyst (Scenarios 46–55):** Grounded factor decomposition (e.g. why GOP decreased while occupancy rose), no raw SQL, facts vs predictions vs hypotheses.
8. **Decision Intelligence & State Machine (Scenarios 56–65):** Full 12-state machine, immutable approved versions, initiative milestone tracking, outcome vs baseline review.
9. **GRC & NIST CSF 2.0 Controls (Scenarios 66–70):** Continuous control monitoring, automated evidence attachment, expired evidence transitions.
10. **Data Privacy, Classification & Residency (Scenarios 71–74):** 5-tier classification, regional boundary enforcement, legal hold erasure protection.
11. **AI Model Governance & NIST AI RMF (Scenarios 75–77):** Model risk records, emergency suspension, deployment gating.
12. **Executive Reporting Studio & Resilience (Scenarios 78–80):** Board pack publication workflow, distribution lists, pipeline crash recovery from durable checkpoints.
