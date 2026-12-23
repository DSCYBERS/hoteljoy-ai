# Phase 4 Enterprise: AI Operations Agents & Workflow Orchestration

## 1. 8 Specialized Operational Agents Architecture

| Agent Name | Operational Domain | Tool Allowlist Scope |
|---|---|---|
| **OperationsSupervisorAgent** | Cross-department health, bottleneck detection, shift handover summaries | Read-only metrics, exception scanner, draft handover notes |
| **FrontDeskCoordinatorAgent**| Arrival timing, VIP alerts, room allocation advisory | Read reservation queue, suggest room allocation score |
| **HousekeepingPlannerAgent** | Turnaround scheduling, floor balancing, linen restock alerts | Read room statuses, reprioritize task queue |
| **MaintenanceAnalystAgent** | Recurring equipment faults, spare part forecasts, vendor alerts | Read work orders, calculate MTTR (Mean Time To Repair) |
| **KitchenOperationsAgent** | KDS course pacing, delayed ticket alerts, chef station balancing | Read active tickets, flag preparation delays |
| **GuestServiceAgent** | Triage in-app guest inquiries, draft concierge recommendations | Read guest requests, draft message responses |
| **InventoryAnalystAgent** | Recipe yield variance, reorder alerts, supplier purchase suggestions | Read stock levels, suggest purchase order drafts |
| **NightAuditAssistantAgent** | Precheck exception analysis, cashier variance detection | Read night audit checks, generate daily financial report |

---

## 2. Hard Governance & Human Gateway
AI agents operate strictly within deterministic guardrails:
1. **Zero SQL Injection**: Prompts are sanitized; tools execute parameterized server functions, never raw SQL.
2. **Prohibited Autonomous Actions**:
   - Folio refunds or adjustments.
   - Room cancellations or moves.
   - Physical room release from outage without supervisor confirmation.
   - Staff permission modifications.
   - Rate publishing to OTAs.
3. Every recommendation must provide an explicit `evidenceRef` pointing to verified database records.
