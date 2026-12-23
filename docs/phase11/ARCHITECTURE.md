# AI HOTEL OS — PHASE 11: ENTERPRISE HOSPITALITY FINANCE ERP
## Master Architecture Specification: Double-Entry Ledger, Procure-to-Pay & AI Profit Intelligence

### 1. Executive Summary
Phase 11 introduces a comprehensive, hospitality-specific financial enterprise resource planning (ERP) engine into AI Hotel OS. It bridges operational hotel transactions (PMS folios, POS tickets, advance deposits, OTA commissions, procurement, stock receipts, and maintenance assets) with immutable double-entry accounting, auditable reconciliations, multi-property consolidation, and USALI-aligned reporting.

### 2. High-Level Financial System Architecture
```
+----------------------------------------------------------------------------------------------------+
|                                    FINANCIAL GOVERNANCE & REPORTING                                |
|  +--------------------+  +--------------------+  +----------------------+  +---------------------+ |
|  | Financial Close    |  | Group Consolidation|  | USALI Dept P&L / GOP |  | AI Profit Supervisor| |
|  | (Period Lock / Rec)|  | (Intercompany Elim)|  | (Rooms, F&B, Spa)    |  | (Advisory Only)     | |
|  +--------------------+  +--------------------+  +----------------------+  +---------------------+ |
+--------------------------------------------------^-------------------------------------------------+
                                                   |
+--------------------------------------------------v-------------------------------------------------+
|                                    IMMUTABLE DOUBLE-ENTRY GENERAL LEDGER                           |
|  +-----------------------------------------------------------------------------------------------+ |
|  | Balanced Journal Batches (Sum Debits == Sum Credits in Integer Minor Currency Units)          | |
|  | Journal States: DRAFT -> VALIDATING -> APPROVED -> POSTED (Immutable) -> REVERSED             | |
|  | Idempotent Accounting Event Inbox (sourceSystem:sourceEventId:effectType Uniqueness)          | |
|  +-----------------------------------------------------------------------------------------------+ |
+-------^---------------------^----------------------^-----------------------^-------------------^---+
        |                     |                      |                       |                   |
+-------v-------+     +-------v-------+      +-------v-------+       +-------v-------+   +-------v-------+
| Revenue &     |     | Procure-to-   |      | Accounts      |       | Treasury &    |   | Fixed Assets  |
| Deposits      |     | Pay (P2P)     |      | Receivable    |       | Bank Rec      |   | & Depreciation|
| - Room Nights |     | - Requisition |      | - Corporate AR|       | - Bank CSV    |   | - Asset Reg   |
| - POS Sales   |     | - Purchase Ord|      | - Agency AR   |       | - Processor Cl|   | - Straight-Lin|
| - Deposit Liab|     | - Goods Rcpt  |      | - Aging (30+) |       | - Cash Counts |   | - Capitaliz'n |
| - OTA Comm'n  |     | - 3-Way Match |      | - Credit Limit|       | - Reconcile   |   | - Disposal    |
+---------------+     +---------------+      +---------------+       +---------------+   +---------------+
        ^                     ^                      ^                       ^                   ^
+-------+---------------------+----------------------+-----------------------+-------------------+---+
|                                  EXISTING OPERATIONAL SUBLEDGERS & PMS                             |
|  [Guest Folios]  [Night Audit]  [Restaurant POS]  [OTA Channel Mgr]  [Stock Inventory]  [BMS Assets] |
+----------------------------------------------------------------------------------------------------+
```

### 3. Core Accounting Invariants (P0)
1. **Double-Entry Equilibrium**: Every posted journal entry strictly satisfies $\sum \text{Debits} = \sum \text{Credits}$. Enforced within the database transaction in exact minor units (integer cents) to eliminate floating-point rounding errors.
2. **Immutability of Posted Entries**: Once posted, a journal entry cannot be edited or deleted. Corrections must be made via authorized reversing journals.
3. **One Financial Source of Truth & Idempotency**: Business events (night audit room charge, POS bill payment, deposit receipt) produce exactly one accounting effect via deterministic idempotency keys (`sourceSystem:sourceEventId:effectType`).
4. **Advance Deposits Are Liabilities**: Guest advance payments are credited to `GUEST_DEPOSIT_LIABILITY`, not recognized as earned revenue until service delivery or deposit application.
5. **AI Separation of Powers**: AI financial agents operate strictly in read-only analysis and scenario modeling mode. AI models are prohibited from posting journals, issuing refunds, modifying bank accounts, releasing payments, or unlocking closed periods.
