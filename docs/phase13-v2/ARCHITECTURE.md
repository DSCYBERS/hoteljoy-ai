# AI HOTEL OS — PHASE 13 V2: GLOBAL WORKFORCE INTELLIGENCE CLOUD
## System Architecture & Enterprise Boundaries

### 1. Vision & Architectural Scope
Phase 13 V2 extends the AI Hotel OS into an institutional-grade, multi-property workforce intelligence platform. It bridges hospitality operations (front desk, housekeeping, F&B, banquet, maintenance) with human capital management, labor law compliance, payroll reconciliation, and governed AI optimization.

```
+----------------------------------------------------------------------------------------------------+
|                                    GLOBAL WORKFORCE COMMAND CLOUD                                   |
|  Hotel Groups · HR Directors · Department Heads · Staff Super App · Payroll Teams · AI Supervisors |
+----------------------------------------------------------------------------------------------------+
       |                              |                              |                        |
       v                              v                              v                        v
+-----------------------+  +-----------------------+  +-----------------------+  +-------------------+
|  Employee Trust Graph |  |  Staffing Twin 2.0    |  |  Roster Optimizer 2.0 |  | Payroll Integrity |
|  - Legal Employers    |  |  - Real Presence      |  |  - Multi-Objective   |  | - Reconciled Input|
|  - Assignment History |  |  - Coverage Risks     |  |  - Constraint Solver  |  | - Export Gates    |
|  - Zero-Trust IAM     |  |  - Demand Forecasts   |  |  - Fairness Analytics |  | - GL Audit Trail  |
+-----------------------+  +-----------------------+  +-----------------------+  +-------------------+
       |                              |                              |                        |
       +------------------------------+------------------------------+------------------------+
                                      |
                                      v
+----------------------------------------------------------------------------------------------------+
|                                 CORE AI HOTEL OS PLATFORM (PHASES 1–12 V2)                          |
|   PMS · POS & KDS · Channel Manager · Guest Super App · Building Infrastructure · General Ledger   |
+----------------------------------------------------------------------------------------------------+
```

### 2. Core Domain Boundaries & Principles
1. **Four Separation of Categories:**
   - **Verified Employment Facts:** Legal employer, contract, verified attendance events, approved leave, certified qualifications.
   - **Simulated Staffing Plans:** Multi-objective schedule alternatives (Plan A, B, C), scenario cost simulations.
   - **Model Recommendations:** Advisory workload forecasts, overtime risk flags, skill gap suggestions.
   - **Approved Workforce Decisions:** Human manager-approved published rosters, approved timesheets, authorized payroll batches.
2. **Strict Invariant Equations:**
   - $\text{Scheduled Hours} \neq \text{Clocked Hours} \neq \text{Reviewed Worked Hours} \neq \text{Payroll Approved Hours}$
   - $\text{APPROVED} \neq \text{EXPORTED} \neq \text{PROVIDER\_ACCEPTED} \neq \text{PAID}$
   - AI predictions $\neq$ employment facts.
3. **Multi-Jurisdiction Policy as Code:**
   - Dynamic effective-dating covering India's 4 Central Labour Codes (effective Nov 21, 2025), EU AI Act high-risk worker governance & EU Working Time Directive, and US FLSA / California rest break requirements.
4. **Zero-Trust HR Security:**
   - Field-level encryption for sensitive tax IDs and bank tokens.
   - Isolation of confidential HR cases (POSH, grievances, whistleblowers) from direct line managers.
   - Strict session termination and access revocation upon employee separation.
