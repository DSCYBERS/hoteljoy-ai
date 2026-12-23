# Phase 14 V2: Architecture Planes & Domain Boundaries

### 1. Conceptual Layering
```
+---------------------------------------------------------------------------------+
|                        EXECUTIVE EXPERIENCE PLANE                                |
|  CEO/CFO Suite · Owner Monthly Packs · Board Reporting Studio · Governance UI  |
+---------------------------------------------------------------------------------+
                                      ▲
                                      │ (Approved Scenarios & Explanations)
+---------------------------------------------------------------------------------+
|                       AI DECISION SUPPORT PLANE                                 |
|  Executive AI Query Gateway · Grounded Specialist Analysts · Decision Memory    |
+---------------------------------------------------------------------------------+
                                      ▲
                                      │ (Governed Semantic Queries & Lineage)
+---------------------------------------------------------------------------------+
|                       GOVERNANCE & TRUST CONTROL PLANE                          |
|  Data Trust Firewall · Semantic KPI Engine · Contracts as Code · GRC Monitoring |
+---------------------------------------------------------------------------------+
                                      ▲
                                      │ (Temporal Analytical Snapshots)
+---------------------------------------------------------------------------------+
|                       ANALYTICAL DATA PLANE                                     |
|  Multi-Region Projections · Replay Engine · Cross-System Reconciliation Ledgers  |
+---------------------------------------------------------------------------------+
                                      ▲
                                      │ (Durable Ingestion & Outbox Events)
+---------------------------------------------------------------------------------+
|                       CANONICAL BUSINESS PLANE (PHASES 1–13)                    |
|  PMS · POS · General Ledger · Workforce HCM · OTA Hub · Building IoT Gateway     |
+---------------------------------------------------------------------------------+
```

### 2. Separation of Concerns & Security Boundaries
1. **Canonical Business Plane**:
   - Contains operational systems of record (Phases 1–13).
   - Only domain services can mutate canonical business tables (reservations, guest balances, shift schedules, GL journals).
   - Publishes immutable domain events and authorized reporting snapshots.

2. **Analytical Data Plane**:
   - Strictly derived. Ingests events and generates versioned temporal snapshots.
   - Contains zero write access to canonical business plane databases.
   - Supports deterministic historical replay and backfilling without side-effects.

3. **Governance & Trust Control Plane**:
   - Evaluates data contracts, checks schemas, and executes quality rules.
   - Intercepts unverified or conflicting data before downstream usage.
   - Maintains cryptographic audit evidence for regulatory and internal controls.

4. **AI Decision Support Plane**:
   - Operates strictly via permission-scoped, typed metric tools (`getApprovedMetric`, `compareApprovedMetrics`).
   - Zero raw SQL privileges.
   - Cannot execute autonomous operational mutations.
