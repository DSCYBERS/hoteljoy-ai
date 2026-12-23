# Phase 20: Global Hospitality Network Intelligence — Domain Boundaries & Canonical Invariants

### 1. Inviolable Architectural Boundaries

Phase 20 is strictly an **intelligence, optimization, and coordination layer**. It does not own or duplicate canonical business records.

```
┌──────────────────────────────────────────────────────────────────────────────┐
│                            CANONICAL AUTHORITY MAP                           │
├─────────────────────────┬──────────────────────────┬─────────────────────────┤
│ Domain / Business Logic │ Authoritative Subsystem  │ Phase 20 Role           │
├─────────────────────────┼──────────────────────────┼─────────────────────────┤
│ Room Inventory & Stays  │ Phase 1 PMS / CRS        │ Derived observation     │
│ Live OTA Distribution   │ Phase 2 Channel Manager  │ ZERO ACCESS (PROTECTED) │
│ Room Pricing & Rates    │ Phase 3 Revenue Mgmt     │ Read-only own-group pace│
│ Task & Maintenance Exec │ Phase 4 Hotel Ops        │ Read telemetry, propose │
│ Tenant IAM & Billing    │ Phase 5 Multi-Tenant     │ Scoped participation    │
│ Security & Encryption   │ Phase 6 Security Base    │ Authorization check     │
│ External Developer APIs │ Phase 8 API Platform     │ Integration bridge      │
│ Financial GL & Folios   │ Phase 11 Financial ERP   │ Intercompany settlement │
│ Guest Profiles & PII    │ Phase 12 Guest Cloud     │ Consent-gated minimal   │
│ Employee Rosters & Wage │ Phase 13 Workforce OS    │ Proposal with manager ok│
│ Semantic Metric Defs    │ Phase 14 Executive Cloud │ Standardized formulas   │
│ Deployment Release Gate │ Phase 15 Assurance       │ Verification tokens     │
│ Fleet Incident Registry │ Phase 16 Fleet Ops       │ Incident correlation    │
│ Agent Execution Runtime │ Phase 19 AI Studio       │ Council agent host      │
└─────────────────────────┴──────────────────────────┴─────────────────────────┘
```

### 2. Forbidden Actions in Phase 20 (R4 Prohibited)

1. **No Live OTA Inventory Publishing**:
   - The network coordination layer cannot mutate live rate calendars, allotment counts, or publish ARI to OTAs. All ARI flows exclusively through Phase 2 First-Party Channel Manager.
2. **No Competitor Pricing Coordination (Antitrust Violation)**:
   - Exchanging nonpublic future prices, sharing competitor occupancy intentions, or running algorithms that coordinate room rates across independent hotel operators is blocked.
3. **No Autonomous Financial Transfers**:
   - The network cannot move money between separate legal entities, post General Ledger entries, or execute payment refunds. Financial actions require signed intercompany settlement agreements processed via Phase 11.
4. **No Autonomous Staff Reassignment**:
   - The network cannot reassign employees to different legal entities or alter hourly wages. Cross-property assistance creates a proposal that requires source GM, receiving GM, and employee consent.
5. **No Unilateral Guest Re-accommodation**:
   - Moving guests to an alternative property requires explicit guest consent, receiving property PMS room allocation, and rate differential authorization.
6. **No Direct Physical IoT Control**:
   - Network layer cannot issue lock-unlock, thermostat override, or fire alarm commands across properties.
