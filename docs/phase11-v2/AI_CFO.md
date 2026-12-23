# Phase 11 V2: Governed AI CFO Scenario Lab & Supervisor

### Core Tenet
The AI CFO operates exclusively in a **Read-Only / Scenario Simulation / Advisory** capacity.

### Permitted AI Capabilities
1. **Scenario Simulation Engine:**
   - Simulates occupancy shocks (-15% occupancy, ADR compression of 10%).
   - Models vendor inflation shock (+8% energy/food supply cost).
   - Generates simulated P&L, balance sheet, and cash flow projections.
   - All simulated journals MUST carry the immutable tag: `FORECAST_SIMULATION_NOT_POSTED_TO_LEDGER`.

2. **CFO Narrative Generation:**
   - Synthesizes monthly USALI variances into executive management commentary.
   - Identifies top drivers of GOPPAR variance against budget and prior year.

### Absolute Hard-Coded Invariants
The AI CFO has **NO MUTATION PERMISSIONS** on live accounting records:
- Cannot post or edit General Ledger journal entries.
- Cannot initiate or approve bank payments or wire transfers.
- Cannot release Accounts Payable batches.
- Cannot unlock or advance closed fiscal accounting periods.
- Cannot alter Chart of Accounts mappings or policy definitions.

Any execution attempt targeting mutation routes triggers:
`SECURITY_ALERT_AI_FINANCIAL_MUTATION_PROHIBITED`
with an immediate high-priority audit security log.
