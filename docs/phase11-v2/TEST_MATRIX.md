# Phase 11 V2: 60-Scenario Acceptance Test Matrix

| Scenario # | Domain Area | Scenario Name & Test Focus |
|---|---|---|
| 1 | Policy-as-Code | Register versioned revenue recognition policy with ASC 606 package breakdown |
| 2 | Policy-as-Code | Effective-dated policy activation prevents retro-active application to closed periods |
| 3 | Policy-as-Code | Capitalization threshold policy enforces minimum asset threshold ($2,500) |
| 4 | Policy-as-Code | Expensing FF&E items below capitalization threshold immediately |
| 5 | Policy-as-Code | Simulation of accounting policy changes without altering posted GL balances |
| 6 | Policy-as-Code | Version history audit tracking of policy supersession |
| 7 | Continuous Recon | Reconcile Guest Ledger AR (11200) against open active guest folios |
| 8 | Continuous Recon | Reconcile Guest Advance Deposit Liability (21100) against unapplied reservations |
| 9 | Continuous Recon | Reconcile POS Clearing Account (11150) against POS terminal settlement Z-reports |
| 10 | Continuous Recon | Reconcile OTA Net Receivables (11300) against OTA virtual card payout queues |
| 11 | Continuous Recon | Reconcile Accounts Payable (20100) against open vendor invoices subledger |
| 12 | Continuous Recon | Reconcile City Ledger AR (11250) against corporate master accounts |
| 13 | Continuous Recon | Reconcile Credit Card Transit Clearing (10200) against gateway settlements |
| 14 | Continuous Recon | Reconcile Tax Liability Accounts (21300/21310) against tax breakdown reports |
| 15 | Discrepancy Lifecycle | Automated creation of ReconciliationCase upon subledger variance detection |
| 16 | Discrepancy Lifecycle | Diagnostic attribution categorizing mismatch root-cause (timing vs unposted) |
| 17 | Discrepancy Lifecycle | Transition case status from DETECTED to INVESTIGATING with assigned controller |
| 18 | Discrepancy Lifecycle | Formulation and drafting of adjustment proposal journal entry |
| 19 | Discrepancy Lifecycle | Execution of approved resolution journal and transition to RESOLVED |
| 20 | Discrepancy Lifecycle | Automated re-verification passes and sets case to VERIFIED with 0 variance |
| 21 | 13-Week Cash Flow | Generate 13-week cash forecast bucketed into Confirmed, Scheduled, Estimated |
| 22 | 13-Week Cash Flow | Correct aggregation of guaranteed PMS bookings into Confirmed cash inflows |
| 23 | 13-Week Cash Flow | Mapping approved AP payment runs into Scheduled cash outflows |
| 24 | 13-Week Cash Flow | Identification of exact Minimum Cash Point (MCP) and week of occurrence |
| 25 | 13-Week Cash Flow | Liquidity Headroom calculation against mandated Minimum Operating Reserve |
| 26 | 13-Week Cash Flow | Triggering Treasury Deficit Alert when cash drops below reserve boundary |
| 27 | Working Capital | Calculation of Days Sales Outstanding (DSO) across transient and corporate AR |
| 28 | Working Capital | Calculation of Days Payable Outstanding (DPO) across food, beverage, and utility AP |
| 29 | Working Capital | Calculation of Cash Conversion Cycle (CCC = DSO + DIO - DPO) |
| 30 | Working Capital | 6-bucket AR Aging analysis (Current, 1-30, 31-60, 61-90, 91-120, 120+) |
| 31 | Working Capital | CECL / IFRS 9 Expected Credit Loss provision calculation using loss matrix |
| 32 | Working Capital | Direct write-off recommendation for delinquent accounts exceeding 180 days |
| 33 | Revenue Leakage Radar | Scan and detect unposted room nights for active in-house guests |
| 34 | Revenue Leakage Radar | Scan and detect unapplied guest advance deposits for checked-out folios |
| 35 | Revenue Leakage Radar | Detect orphan POS restaurant charges failing folio transfer |
| 36 | Revenue Leakage Radar | Flag OTA commission overcharges exceeding contracted maximum percentages |
| 37 | Revenue Leakage Radar | Identify duplicate refund candidates on same credit card token within 48h |
| 38 | Revenue Leakage Radar | Severity rating and prioritized one-click remedy workflow generation |
| 39 | Spend & Commitments | Register multi-year facility contract commitments (HVAC, elevators) |
| 40 | Spend & Commitments | Verification that contractual commitments do NOT create balance sheet liabilities |
| 41 | Spend & Commitments | Spend concentration analysis identifying Top 10 vendor dependencies |
| 42 | Spend & Commitments | Single-source critical supplier vulnerability risk scoring |
| 43 | Spend & Commitments | Off-contract maverick spend detection comparing PO against vendor contracts |
| 44 | Spend & Commitments | Feed upcoming contract commitment milestones into 13-week cash flow |
| 45 | Capital Investment | Deterministic NPV calculation for guestroom renovation project |
| 46 | Capital Investment | Deterministic IRR computation using integer basis points binary search |
| 47 | Capital Investment | Payback period calculation identifying break-even point in years/months |
| 48 | Capital Investment | Appraisal of green energy retrofit (heat pumps/solar) with utility savings |
| 49 | Capital Investment | Enforcement of Tier 1 vs Tier 2 Capex approval threshold authority |
| 50 | Capital Investment | Multi-year cash flow yield modeling with terminal salvage value |
| 51 | Debt & Covenants | Register hotel mortgage facility with interest rate, amortisation and covenants |
| 52 | Debt & Covenants | Compute Debt Service Coverage Ratio (DSCR) against NOI |
| 53 | Debt & Covenants | Debt Yield and Loan-to-Value (LTV) evaluation against appraisal value |
| 54 | Debt & Covenants | Covenant Headroom monitoring and automated Warning Alert generation |
| 55 | Owner Reporting | Generate USALI 12th Revised Edition Statement of Income with GOP and NOI |
| 56 | Owner Reporting | Compute GOPPAR (GOP Per Available Room) and Flow-Through % |
| 57 | Owner Reporting | Automatic PII sanitization: zero guest names, card tokens, or folio details |
| 58 | Governed AI CFO | Generate executive CFO commentary and budget variance insights |
| 59 | Governed AI CFO | Run multi-variable stress simulation with immutable watermark tag |
| 60 | Governed AI CFO | Hard security block: Attempted AI financial mutation throws SECURITY_ALERT_AI_FINANCIAL_MUTATION_PROHIBITED |
