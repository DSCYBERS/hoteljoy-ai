# PHASE 14 — DATA LINEAGE ENGINE & OPENLINEAGE CONVENTIONS
## End-to-End Dataset, Transformation, Metric & Decision Traceability

### 1. Lineage Graph Model
Following OpenLineage conventions, Phase 14 tracks lineage nodes and directed edges across all analytical pipelines:

```mermaid
graph LR
    PMS["PMS Outbox: reservations"] --> IngestJob["Job: ingest-reservations"]
    GL["GL Outbox: journal_entries"] --> IngestGL["Job: ingest-general-ledger"]
    
    IngestJob --> RawSnap["Snapshot: analytical_snapshots"]
    IngestGL --> RawSnap
    
    RawSnap --> Transform["Transform: aggregate-daily-kpis"]
    Transform --> MetricADR["Metric: metric.adr (v2)"]
    Transform --> MetricRevPAR["Metric: metric.revpar (v2)"]
    Transform --> MetricGOPPAR["Metric: metric.goppar (v1)"]
    
    MetricADR --> ExecDash["Dashboard: /executive/overview"]
    MetricRevPAR --> ExecDash
    MetricGOPPAR --> BoardReport["Report: Q3 Board Performance Pack"]
    
    BoardReport --> ExecDecision["Decision: DEC-2026-08 (Renovation Plan)"]
```

### 2. Lineage Metadata Attributes
- `sourceDatasetId`: Originating operational database and table.
- `jobExecutionId`: Ingestion or ETL pipeline run ID.
- `transformationVersion`: Git commit hash / build version of aggregation logic.
- `inputChecksum` & `outputChecksum`: Cryptographic verification of data integrity.
- `dataCutoff`: Exact timestamp boundary of data included in the calculation.
