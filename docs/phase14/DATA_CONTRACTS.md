# PHASE 14 — DATA PRODUCT CONTRACTS & PIPELINES
## Versioned Schemas, Invariants, Quality Gates & Freshness SLAs

### 1. Data Contract Specification
A Data Contract is a formally negotiated, versioned schema agreement between data producers and downstream executive consumers.

```json
{
  "contractId": "contract-pms-reservation-v1",
  "datasetId": "pms.reservations",
  "version": 1,
  "producer": "PMS_CORE_TEAM",
  "schema": {
    "reservationId": { "type": "string", "required": true },
    "propertyId": { "type": "string", "required": true },
    "checkInDate": { "type": "string", "format": "date", "required": true },
    "checkOutDate": { "type": "string", "format": "date", "required": true },
    "roomNights": { "type": "integer", "min": 1, "required": true },
    "totalAmountMinorUnits": { "type": "integer", "min": 0, "required": true },
    "currency": { "type": "string", "length": 3, "required": true },
    "status": { "type": "string", "enum": ["CONFIRMED", "CHECKED_IN", "CHECKED_OUT", "CANCELLED"] }
  },
  "invariants": [
    "checkOutDate > checkInDate",
    "totalAmountMinorUnits >= 0"
  ],
  "freshnessSLASeconds": 60,
  "retentionDays": 2555
}
```

### 2. Contract Validation States
During ingestion, incoming event payloads are validated against the active contract:
- `VALID`: Schema and invariants strictly satisfied.
- `DEGRADED`: Non-critical optional fields missing; pipeline continues with telemetry warning.
- `INCOMPATIBLE`: Breaking schema change detected; payload routed to dead-letter quarantine without polluting executive analytics.
- `STALE`: Freshness SLA breached; flags affected dependent dashboards.
