# Phase 9 — Data Lineage & Provenance Tracking
## Auditability, Temporal Cutoffs & Calculation Reproducibility

### 1. Lineage Metadata Standard
Every derived calculation, simulation run, forecast, and agent recommendation must record:
- `calculationId`: Globally unique identifier.
- `propertyId` & `tenantId`: Strict tenancy boundaries.
- `businessDate`: Operational hotel date context.
- `sourceSnapshotTimestamp`: Exact cutoff timestamp of the underlying Digital Twin state.
- `modelIdentifier`: Identifier and version of the analytical engine or LLM.
- `parameterHash`: SHA-256 hash of all input parameters and seeds.
- `evidenceReferences`: Array of specific canonical record IDs (`reservationId`, `taskId`, `ticketId`) used to justify the output.

### 2. Immutability of Projections
Once a forecast, simulation, or proposal is generated, its record is immutable. Any modification generates a new version with pointer back to the parent lineage.
