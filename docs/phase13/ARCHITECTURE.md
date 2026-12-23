# AI Hotel OS — Phase 13 Architecture Specification
## Enterprise Hotel Workforce Operating System, Staff Intelligence & Human Capital Management

### 1. Executive Summary & Core Mission
Phase 13 establishes a comprehensive, production-grade **Workforce Operating System and Human Capital Management (HCM) Platform** inside AI Hotel OS. It unifies the workforce running the hotel with front desk, housekeeping, food & beverage, kitchen, maintenance, and financial ledgers—without sacrificing employee privacy, bypassing legal working-time limits, or delegating adverse employment decisions to opaque AI models.

```
+----------------------------------------------------------------------------------------------------+
|                                    HOTEL WORKFORCE CLOUD                                           |
|   - Staff Super App (/staff): Schedules, Shift Swaps, Attendance, Timesheets, Training, Requests   |
|   - Manager Workforce Center (/dashboard/workforce): Roster Optimization, Coverage, Cost, Safety   |
|   - HR Operations Center (/platform/hr): Master Data, Onboarding, Policies, Payroll Export, Audits  |
+----------------------------------------------------------------------------------------------------+
                                                  |
                                                  v
+----------------------------------------------------------------------------------------------------+
|                                  PHASE 13 DOMAIN CONTROLLERS                                       |
|   +------------------------------------+    +--------------------------------------------------+   |
|   | EmployeeMasterDataServer           |    | LaborPolicyEngineServer                          |   |
|   | - EmployeePerson vs ApplicationUser|    | - India 4 Labour Codes (2025) & ILO Conv. 172    |   |
|   | - Legal entity & multi-property    |    | - Effective-dated jurisdiction rules             |   |
|   +------------------------------------+    +--------------------------------------------------+   |
|   +------------------------------------+    +--------------------------------------------------+   |
|   | ShiftSchedulingServer              |    | ConstraintOptimizerServer                        |   |
|   | - Shift templates & rotating weekly|    | - Deterministic CP-SAT constraint satisfaction   |   |
|   | - Versioned rosters & shift swaps  |    | - Phase 9 demand-driven headcount calculations   |   |
|   +------------------------------------+    +--------------------------------------------------+   |
|   +------------------------------------+    +--------------------------------------------------+   |
|   | AttendanceTimesheetServer          |    | LeaveManagementServer                            |   |
|   | - Raw clock-in provenance          |    | - Entitlements, accruals, carry-forward          |   |
|   | - Audited timesheet reconciliation |    | - Coverage impact & approval workflow            |   |
|   +------------------------------------+    +--------------------------------------------------+   |
|   +------------------------------------+    +--------------------------------------------------+   |
|   | PayrollPreparationServer           |    | TrainingSkillsRegistryServer                     |   |
|   | - Regular, overtime, paid leave    |    | - Role skill requirements & certification expiry |   |
|   | - Batch states (APPROVED != PAID)  |    | - Housekeeping & maintenance task eligibility    |   |
|   +------------------------------------+    +--------------------------------------------------+   |
|   +------------------------------------+    +--------------------------------------------------+   |
|   | WorkplaceSafetyServer              |    | AIWorkforceSupervisorNetwork                     |   |
|   | - Confidential incident reporting  |    | - Advisory specialist agents with human oversight|   |
|   | - Protected whistleblower channels |    | - Zero automated hiring, firing, or wage changes |   |
|   +------------------------------------+    +--------------------------------------------------+   |
+----------------------------------------------------------------------------------------------------+
                                                  |
                                                  v
+----------------------------------------------------------------------------------------------------+
|                                CANONICAL PLATFORM BACKING SYSTEMS                                  |
|   - PMS & Reservations (Phase 1/4): Stay occupancy, arrivals, departures                           |
|   - Housekeeping Task Engine (Phase 4): Cleaning credits, room turnaround quotas                   |
|   - POS & KDS (Phase 4/12): Outlet operating hours, kitchen demand curves                          |
|   - Maintenance & IoT (Phase 4/10): Work orders, certified equipment handler requirements          |
|   - Financial ERP (Phase 11): General Ledger, department labor cost allocation, double-entry audit |
|   - Predictive Cognitive Digital Twin (Phase 9): Forecasted arrivals, covers, and banquet events   |
+----------------------------------------------------------------------------------------------------+
```

### 2. Architectural Principles & Non-Negotiable Invariants
1. **Strict Identity Separation:** `APPLICATION_USER` (system login identity) is never confused with `EMPLOYEE_PERSON` (legal natural person) or `EMPLOYMENT_RELATIONSHIP` (contractual employment with a legal entity).
2. **Zero-AI Autonomous Adverse Decisions:** AI agents are strictly advisory. AI cannot terminate employment, demote, alter salary/wages, invent attendance punches, or approve its own schedule proposals.
3. **Immutability of Attendance Provenance:** Raw clock-in/out timestamps are never mutated or overwritten. Timesheet corrections create versioned adjustments linked to authorized manager approvals and employee dispute records.
4. **Jurisdiction-Specific Labor Policies:** No single global working-time standard is hardcoded. Effective-dated policy rules model local statutory frameworks (e.g., India's 4 Labour Codes 2025, European Working Time Directive, ILO Convention 172).
5. **Exact Currency Minor-Unit Arithmetic:** All wage rates, overtime premiums, allowances, deductions, and labor cost budgets are computed using exact integer minor units (cents/paise) to prevent financial rounding drift.
6. **Payroll Integrity:** An `APPROVED` payroll batch is not `EXPORTED`, an `EXPORTED` batch is not `PROVIDER_ACCEPTED`, and `PROVIDER_ACCEPTED` is never claimed as `PAID` without verified bank disbursement evidence. Automatic bank transfers are prohibited.
