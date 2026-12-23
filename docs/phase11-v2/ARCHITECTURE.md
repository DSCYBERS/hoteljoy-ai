# AI Hotel OS — Phase 11 V2: Institutional-Grade Hotel Finance, Autonomous CFO Intelligence & Global Profit Control
## Architecture & Technical Specification

### 1. Executive Summary
Phase 11 V2 elevates AI Hotel OS into an institutional-grade financial operating system for hotel owners, hotel asset managers, management companies (HMCs), REITs, and private equity sponsors. While Phase 11 V1 established the core double-entry General Ledger (GL), procurement, accounts payable, accounts receivable, treasury reconciliation, fixed asset depreciation, and period close controls, Phase 11 V2 builds the advanced institutional layer:

1. **Policy-as-Code & Versioned Accounting Policy Registry:** Centralized, immutable versioning of accounting policies (revenue recognition, capitalization thresholds, allowance for credit losses, depreciation schedules) with simulation and effective-dated activation.
2. **Continuous Reconciliation Engine & Subledger-to-GL Control Accounts:** Moving from reactive period close to 24/7 automated continuous reconciliation across 8 critical subledger-to-GL streams (PMS Folio to Room Revenue, Guest Deposit Liability, POS Sales to Clearing, OTA Net Receivables, Supplier AP, Guest Ledger AR, Bank Clearing, VAT/GST Clearing) with formal discrepancy case lifecycles (`DETECTED`, `INVESTIGATING`, `PROPOSED_RESOLUTION`, `RESOLVED`, `VERIFIED`).
3. **13-Week Rolling Cash Flow Forecast & Working Capital Engine:** Granular weekly liquidity planning categorizing cash inflows and outflows into `CONFIRMED` (verified bank balances and PMS guaranteed folios), `SCHEDULED` (approved AP payment runs and corporate invoice due dates), and `ESTIMATED` (unbilled corporate credit exposure and historical demand trends), identifying the exact Minimum Cash Point (MCP) and headroom.
4. **Revenue Leakage & Exception Radar:** Automated multi-dimensional auditing detecting unposted PMS room nights, orphan charges, unapplied guest deposits, duplicate refund candidates, and OTA commission discrepancies exceeding contract caps.
5. **Contract Commitment Register:** Tracking long-term property contracts, equipment leases, software licensing, and operational commitments separately from accounting liabilities, enforcing pre-spend commitment controls.
6. **Capital Investment Studio & Appraisal Engine:** Deterministic financial modeling for property renovations, green/energy retrofits, and guestroom modernizations with exact NPV, IRR, and Payback period calculations, paired with multi-tier Capex approval gates.
7. **Debt & Financing Register with Covenant Monitoring:** Tracking credit facilities, mortgages, and mezzanine debt with automated covenant calculations (Debt Service Coverage Ratio - DSCR, Debt Yield, Interest Coverage, Maximum Loan-to-Value - LTV) and proactive warning triggers.
8. **Owner & Investor Reporting Portal:** Institutional reporting packages delivering USALI 12th Revised Edition (2026) Gross Operating Profit (GOP), GOPPAR, and Flow-Through metrics with complete PII redaction and investor watermark verification.
9. **Governed AI CFO Scenario Lab & Supervisor:** Advisory-only AI CFO engine equipped with typed read-only and simulation tools. Governed by a hard-coded security invariant: AI can NEVER post journals, transfer funds, release payments, or unlock accounting periods. Any attempt triggers `SECURITY_ALERT_AI_FINANCIAL_MUTATION_PROHIBITED`.
10. **Audit Evidence Vault:** Immutable, tamper-evident ledger of financial evidence packages with SHA-256 hash chains, export bundles, and complete auditor access audit trails.

```
                                      +---------------------------------------------+
                                      |          Institutional Owner / CFO          |
                                      +---------------------------------------------+
                                                             |
                                                             v
+-----------------------------------------------------------------------------------------------------------------------+
|                                              PHASE 11 V2 CFO CONTROL PLANE                                            |
|                                                                                                                       |
|  +---------------------------+   +---------------------------+   +---------------------------+   +-----------------+  |
|  | Policy-as-Code Registry   |   | Continuous Reconciliation |   | 13-Week Cash Forecast     |   | Leakage Radar   |  |
|  | - Versioned Policies      |   | - 8 Subledger Control A/Cs|   | - Confirmed/Sched/Est     |   | - Orphan Folios |  |
|  | - Simulation / Effective  |   | - Discrepancy Lifecycles  |   | - Minimum Cash Point      |   | - OTA Overcharge|  |
|  +---------------------------+   +---------------------------+   +---------------------------+   +-----------------+  |
|                                                                                                                       |
|  +---------------------------+   +---------------------------+   +---------------------------+   +-----------------+  |
|  | Capital Investment Studio |   | Debt & Covenant Monitor   |   | Owner Reporting Portal    |   | Governed AI CFO |  |
|  | - NPV / IRR / Payback     |   | - DSCR / LTV / Debt Yield |   | - USALI 12th Ed / GOPPAR  |   | - Read-only/Sim |  |
|  | - Capex Approval Gates    |   | - Headroom / Breach Alert |   | - PII-Clean Packages      |   | - Hard Mutation |  |
|  +---------------------------+   +---------------------------+   +---------------------------+   |   Prohibition   |  |
|                                                                                                  +-----------------+  |
+-----------------------------------------------------------------------------------------------------------------------+
                                                             |
                                                             v
+-----------------------------------------------------------------------------------------------------------------------+
|                                             PHASE 11 V1 GENERAL LEDGER CORE                                           |
|   Chart of Accounts  |  Double-Entry Journal Engine  |  Multi-Currency / FX  |  Period Close & Audit Trail            |
+-----------------------------------------------------------------------------------------------------------------------+
```
