# PHASE 14 — API CONTRACTS & SERVER FUNCTIONS
## REST & Typed Server Functions for Executive Intelligence & Governance

### 1. Endpoint Inventory
```
DATA CATALOG & FABRIC:
- GET  /api/v1/intelligence/data-products
- GET  /api/v1/intelligence/data-products/:id
- POST /api/v1/intelligence/ingest-run

METRIC SEMANTIC LAYER:
- GET  /api/v1/intelligence/metrics
- GET  /api/v1/intelligence/metrics/:id
- POST /api/v1/intelligence/metrics/query

DATA QUALITY & LINEAGE:
- GET  /api/v1/intelligence/data-quality
- GET  /api/v1/intelligence/data-quality/findings
- GET  /api/v1/intelligence/lineage/:resourceId
- GET  /api/v1/intelligence/reconciliations

EXECUTIVE INTELLIGENCE & AI:
- GET  /api/v1/executive/overview
- GET  /api/v1/executive/portfolio
- POST /api/v1/executive/ai-analysis
- POST /api/v1/executive/scenarios

DECISION GOVERNANCE:
- GET  /api/v1/executive/decisions
- POST /api/v1/executive/decisions
- POST /api/v1/executive/decisions/:id/submit
- POST /api/v1/executive/decisions/:id/approve

GRC, RISKS & CONTROLS:
- GET  /api/v1/governance/risks
- GET  /api/v1/governance/controls
- POST /api/v1/governance/control-evaluations

REPORTS:
- GET  /api/v1/executive/reports
- POST /api/v1/executive/reports
- POST /api/v1/executive/reports/:id/publish
```
