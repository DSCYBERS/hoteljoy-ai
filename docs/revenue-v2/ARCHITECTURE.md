# Revenue Command Center V2 — System Architecture

## 1. Executive Summary & Mission
The Revenue Command Center V2 is an enterprise Revenue Intelligence and Decision Execution System designed for AI Hotel OS. It bridges data-driven revenue forecasting, dynamic pricing optimization, multi-property portfolio management, audited human approval workflows, and transaction-safe rate distribution across internal PMS/CRS and external OTA channels.

Every rate change initiated by humans or recommended by AI must possess a complete, tamper-resistant, and traceable audit path from source telemetry (historical pickup, demand forecasts, competitor rates) to verified OTA distribution receipts.

---

## 2. High-Level System Topology

```
+----------------------------------------------------------------------------------------------------+
|                                    CONTROL PLANE & USER INTERFACES                                 |
|  +--------------------------------+  +-------------------------------+  +-----------------------+  |
|  | Multi-Hotel Portfolio Console   |  | Revenue Intelligence Center   |  | AI Revenue Copilot V2 |  |
|  | - Cross-property benchmarking  |  | - Forecasting & Booking Curves|  | - Read-only analytics |  |
|  | - Unified portfolio KPIs      |  | - Opportunity Scanner (14 cat)|  | - Proposal drafting   |  |
|  | - Tenant-isolated aggregation  |  | - What-If Scenario Simulator  |  | - Prompt sanitized    |  |
|  +--------------------------------+  +-------------------------------+  +-----------------------+  |
+----------------------------------------------------------------------------------------------------+
                                                   |
                                                   v
+----------------------------------------------------------------------------------------------------+
|                                      DECISION & GOVERNANCE GATEWAY                                 |
|  +--------------------------------+  +-------------------------------+  +-----------------------+  |
|  | Multi-Line Proposal Workspace  |  | Deterministic Risk Engine     |  | Four-Eyes State Mach. |  |
|  | - Room type & date ranges      |  | - LOW / MED / HIGH / CRITICAL |  | - Strict role ranking |  |
|  | - Rate floor / ceiling bounds  |  | - Margin & delta constraints  |  | - Self-approval ban   |  |
|  | - Optimistic concurrency lock  |  | - OTA exposure calculation    |  | - Dual approval rules |  |
|  +--------------------------------+  +-------------------------------+  +-----------------------+  |
+----------------------------------------------------------------------------------------------------+
                                                   | (Approved Proposals Only)
                                                   v
+----------------------------------------------------------------------------------------------------+
|                                      TRANSACTIONAL EXECUTION LAYER                                 |
|  +----------------------------------------------------------------------------------------------+  |
|  | Safe Execution Engine (PricingExecutionService)                                             |  |
|  | - Idempotency key validation (prevents replay/duplicate execution)                         |  |
|  | - Optimistic rate version validation (prevents stale overwrites)                             |  |
|  | - Atomic PMS Rate Mutation (Database Transaction)                                            |  |
|  | - Canonical Outbox Event Generation (`REVENUE_RATE_CHANGED`)                                  |  |
|  +----------------------------------------------------------------------------------------------+  |
+----------------------------------------------------------------------------------------------------+
                                                   |
                     +-----------------------------+-----------------------------+
                     |                                                           |
                     v                                                           v
+------------------------------------------+               +-----------------------------------------+
|        INTERNAL PMS / CRS INVENTORY      |               |     OTA CHANNEL MANAGER & OUTBOX DISP   |
| - Daily Room Rates (`room_rates`)        |               | - Outbox Message Processing             |
| - Booking Engine Inventory Tables        |               | - Channel Distribution Adapters         |
| - PMS Front Desk Folio Calculator        |               | - Delivery Status Tracking:             |
|                                          |               |   BLOCKED, QUEUED, SENDING, ACK,        |
|                                          |               |   VERIFIED, FAILED, UNKNOWN             |
+------------------------------------------+               +-----------------------------------------+
                     |                                                           |
                     +-----------------------------+-----------------------------+
                                                   v
+----------------------------------------------------------------------------------------------------+
|                                    DISTRIBUTION INCIDENT & RECOVERY                                |
|  - Rate disparity detection & alerts (PMS vs OTA)                                                  |
|  - Stale rate quarantine & circuit breaking                                                       |
|  - Exponential backoff retry queue & manual re-sync triggers                                       |
+----------------------------------------------------------------------------------------------------+
```

---

## 3. Core Subsystems & Responsibilities

### 3.1 Revenue Intelligence & Analytics
- **Forecasting Engine V2**: Combines pickup velocity, historical seasonal patterns, cancellation probability, and day-of-week demand models to project 7-day to 90-day demand curves with 90% confidence intervals.
- **Opportunity Scanner**: Continuous evaluation engine checking 14 distinct revenue opportunities (compression nights, pace lags, unbundled ancillary leakage, premium room underselling, rate anomalies).
- **Scenario Simulator**: Deterministic what-if engine computing price elasticity of demand ($\epsilon$), projected revenue, RevPAR shift, OTA net yield (post-commission), and channel distribution variance.

### 3.2 Decision & Approval Gateway
- **Multi-Line Proposal Engine**: Groups rate changes by property, room type, date spans, and distribution channels into coherent atomic proposals.
- **Pricing Risk Service**: Analyzes proposal changes against baseline rates, velocity, and revenue thresholds to classify proposals into LOW, MEDIUM, HIGH, or CRITICAL risk tiers.
- **Four-Eyes Approval State Machine**: Implements formal lifecycle states (`DRAFT` $\to$ `VALIDATING` $\to$ `READY_FOR_REVIEW` $\to$ `PENDING_APPROVAL` $\to$ `APPROVED` $\to$ `EXECUTING` $\to$ `EXECUTED`). Prohibits proposal creators from approving their own submissions; mandates dual approvals for high/critical risk.

### 3.3 Safe Execution & Outbox Synchronization
- **Atomic PMS Rate Mutation**: Executes rate modifications within strict database transactions. Verifies rate version tokens to prevent race conditions.
- **Transactional Outbox**: Writes channel sync jobs to the database in the same transaction as the PMS rate change, ensuring zero rate drift between PMS and external channels.
- **Distribution Monitor & Incident Center**: Tracks delivery status per channel, identifies failed acknowledgments, isolates degraded channels, and provides manual and automated recovery.

### 3.4 Multi-Tenant Data Isolation
- Strict property-level and organization-level boundary enforcement.
- Cross-property portfolio views strictly aggregate only properties belonging to the authorized user's organization.
- Cross-tenant queries are blocked at both application service and database levels.
