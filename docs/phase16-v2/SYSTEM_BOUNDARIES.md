# Phase 16 V2: System Boundaries & Regional Data Isolation

## Domain Boundary Separation

```mermaid
flowchart TD
    subgraph GlobalControlPlane [Global Fleet Operations Control Plane]
        Metadata[Tenant & Property Fleet Metadata]
        SLO[Global Reliability & Error Budgets]
        Cases[Support Cases & Incident Records]
        Runbooks[Typed Recovery Runbook Registry]
        Billing[SaaS Subscription & Entitlement Projections]
    end

    subgraph RegionEast [US-EAST Data Plane]
        PMS1[Hotel A: Canonical PMS & Folio]
        OTA1[OTA Channel Connections]
        Locks1[IoT Lock Secrets & Physical Keys]
        HR1[Staff Payroll & PII]
    end

    subgraph RegionWest [EU-WEST Data Plane]
        PMS2[Hotel B: Canonical PMS & Folio]
        OTA2[OTA Channel Connections]
        Locks2[IoT Lock Secrets & Physical Keys]
        HR2[Staff Payroll & PII]
    end

    GlobalControlPlane -.->|Read-Only Minimized Summaries| RegionEast
    GlobalControlPlane -.->|Read-Only Minimized Summaries| RegionWest
```

## Isolation Invariants
1. **No Central PII Accumulation**: Central operations never replicate guest ID documents, credit card tokens, or employee payroll files.
2. **Read-Only Telemetry Summaries**: Diagnostics receive anonymized metrics and error signatures only.
3. **Region Boundary Enforcement**: Data plane queries cannot cross geopolitical regions without cryptographic authorization and compliance approvals.
