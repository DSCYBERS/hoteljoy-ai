# Phase 22 — Domain Boundaries & Fiduciary Guardrails

**Document ID:** `PHASE22-DOC-02`  
**Standard Compliance:** ISO 21502:2020 (Project Management), ISO 19650 (BIM Information), ASHRAE 202 (Commissioning)

---

## 1. Domain Boundary Invariants

```
+--------------------------------------------------------------------------+
|                        PHASE 21: INVESTMENT APPROVAL                     |
|           Underwritten Budget, Deal Identity, Indicative Valuation        |
+--------------------------------------------------------------------------+
                                     |
                                     v (Approved Investment Handover)
+--------------------------------------------------------------------------+
|                  PHASE 22: HOTEL DEVELOPMENT EXECUTION                   |
|  - Scope & Milestones (WBS)        - Design & BIM Revision Control       |
|  - CPM Master Scheduling           - Field Daily Journals & Materials    |
|  - Cost & Commitments Tracking     - Quality Hold Points & NCRs          |
|  - Contract Administration         - Physical Commissioning Laboratory   |
|  - Room Physical Acceptance        - Departmental Pre-Opening Factory    |
+--------------------------------------------------------------------------+
          |                         |                        |
          v (Physical Handover)     v (Room Released)        v (Gate Passed)
+-------------------+      +------------------+     +----------------------+
| PHASE 11: FINANCE |      | PHASE 1: PMS     |     | PHASE 15 & 16:       |
| GL, AP, Payments, |      | Physical Rooms   |     | Launch Assurance &   |
| Capitalization    |      | Activated        |     | Fleet Onboarding     |
+-------------------+      +------------------+     +----------------------+
```

### Boundary Rules:
1. **Physical Reality vs Virtual Tasks:** A task marked complete in a UI does not prove physical installation or compliance. Physical sign-off requires qualified inspector signature, timestamp, and photograph/certificate reference.
2. **Permit Integrity:** Building permits, health inspection certificates, and certificates of occupancy must originate from recognized statutory authorities with documented permit numbers and expiration dates. AI agents can never mark permits "issued".
3. **Life-Safety Primacy:** Smoke evacuation, emergency egress, fire alarm interlocks, and elevator entrapment safeties must pass independent physical witness tests. Software cannot bypass or simulate life-safety certification.
4. **Channel Isolation:** Room readiness in Phase 22 only grants eligibility to PMS. It does not publish availability to Booking.com or Expedia. Only Phase 2 First-Party Channel Manager can publish ARI after Phase 15 launch gates pass.
5. **Accounting Authority:** Contract variations and payment certificates are commitment notices only. Actual cash movement requires Phase 11 Accounts Payable workflow and CFO authorization.
