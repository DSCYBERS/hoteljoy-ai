# Phase 16 V2: Hotel Launch Dependency Graph & Property Capability Readiness

## Dependency Graph Architecture
Hotel onboarding cannot be completed by clicking a single "Done" button. Mandatory dependencies must be satisfied in topological order:

```mermaid
graph TD
    ROOM_TYPE[Room Inventory Setup] --> RATE_PLAN[Rate Plan Creation]
    RATE_PLAN --> OTA_MAP[OTA Channel Mapping]
    OTA_MAP --> OTA_TEST[OTA ARI Contract Test]
    OTA_TEST --> OTA_APP[OTA Provider Approval]
    OTA_APP --> OTA_LIVE[OTA Live Distribution]

    PAY_SETUP[Payment Gateway Setup] --> PAY_WEBHOOK[Webhook Verification]
    PAY_WEBHOOK --> PAY_RECON[Settlement Reconciliation Test]
    PAY_RECON --> PAY_LIVE[Live Payment Enablement]

    STAFF_RBAC[Staff RBAC Enrollment] --> STAFF_TRAIN[Staff Training Assessment]

    ROOM_TYPE --> P15_GATE[Phase 15 Production Assurance Gate]
    OTA_TEST --> P15_GATE
    PAY_RECON --> P15_GATE
    STAFF_TRAIN --> P15_GATE
    P15_GATE --> CUTOVER[Live Hotel Cutover Approval]
```

## Per-Capability Readiness Status
Every property tracks independent readiness for:
- `PMS`, `DIRECT_BOOKING`, `OTA_ARI`, `OTA_RESERVATIONS`, `PAYMENTS`, `POS`, `FINANCE`, `GUEST_PORTAL`, `DIGITAL_KEYS`, `WORKFORCE`, `AI_AGENTS`, `SMART_PROPERTY`, `ENTERPRISE_ANALYTICS`.
- Statuses: `NOT_CONFIGURED`, `CONFIGURING`, `TESTING`, `EXTERNAL_APPROVAL_PENDING`, `PHASE15_BLOCKED`, `PILOT_READY`, `PILOT_ACTIVE`, `PRODUCTION_APPROVED`, `PRODUCTION_ACTIVE`, `SUSPENDED`, `UNKNOWN`.
