# PHASE 11 ACCEPTANCE TEST MATRIX (60 SCENARIOS)

### Part 1: Core Double-Entry General Ledger (Scenarios 1-10)
1. **Balanced Journal Posting**: Verify journal with equal debits and credits in minor units posts cleanly.
2. **Unbalanced Journal Rejection**: Reject unbalanced journal ($\sum D \ne \sum C$) with atomic transaction rollback.
3. **Exact Currency Arithmetic**: Guarantee zero floating-point drift using integer minor units ($100.00 \to 10000$).
4. **Currency Minor-Unit Precision**: Handle different currency decimals correctly (USD 2, JPY 0, BHD 3).
5. **Account & Period Validation**: Verify accounts exist and fiscal period is currently in `OPEN` state.
6. **Immutable Posted Journal Enforcement**: Block in-place edits or deletions of posted journal records.
7. **Approved Journal Reversal**: Generate paired reversal journal with inverted debits/credits and audit links.
8. **Duplicate Event Idempotency**: Repeated delivery of identical business event yields exactly one accounting effect.
9. **Worker Crash Posting Recovery**: Ensure partial posting crashes roll back cleanly without orphaned ledger lines.
10. **Financial Event Lineage**: Trace posted journal back to originating PMS reservation, folio line, or POS bill.

### Part 2: Hospitality Revenue & Deposits (Scenarios 11-20)
11. **Reservation Booking Revenue Non-Recognition**: Verify booking creation generates zero earned revenue.
12. **Room-Night Revenue Recognition**: Post night audit room charge to `GUEST_RECEIVABLE` and `ROOM_REVENUE`.
13. **Advance Deposit Liability**: Credit advance payment to `GUEST_DEPOSIT_LIABILITY` (balance sheet contract liability).
14. **Deposit Application**: Settle folio by debiting `GUEST_DEPOSIT_LIABILITY` and crediting `GUEST_RECEIVABLE`.
15. **Deposit Refund**: Process advance deposit refund by debiting `GUEST_DEPOSIT_LIABILITY` and crediting `CASH_AND_BANK`.
16. **Cancellation Accounting**: Forfeit non-refundable deposit to `OTHER_INCOME_CANCELLATION_FEES`.
17. **Restaurant POS Revenue Posting**: Recognize food and beverage revenue and tax from closed POS orders.
18. **Room-Service Double-Charge Prevention**: Ensure room service charged to room does not double-count in cash sales.
19. **OTA Commission Accrual**: Accrue channel commission liability upon checkout based on contract percentage.
20. **OTA Settlement Reconciliation**: Reconcile channel payout statement against accrued commission and net receivable.

### Part 3: Procure-to-Pay & Three-Way Match (Scenarios 21-30)
21. **Supplier Duplicate Invoice Detection**: Reject second invoice with identical vendor, invoice number, and amount.
22. **PO Approval Policy**: Enforce approval thresholds and prevent self-approval of high-value POs.
23. **Partial Goods Receipt Matching**: Support partial delivery receipts without premature invoice matching.
24. **Invoice Three-Way Match**: Match PO, GRN, and Supplier Invoice with line-item quantity and price verification.
25. **Price Variance Handling**: Flag price discrepancies exceeding 2% tolerance for management review.
26. **Vendor Bank Verification**: Require independent controller approval for any vendor banking detail change.
27. **Segregation-of-Duties Enforcement**: Prevent AP clerk who entered invoice from approving payment proposal.
28. **AP Aging Calculation**: Categorize unpaid vendor invoices into Current, 1-30, 31-60, 61-90, 90+ buckets.
29. **AR Aging Calculation**: Categorize unpaid corporate accounts into aged buckets with overdue alerts.
30. **Concurrent Corporate Credit Enforcement**: Prevent race conditions where simultaneous bookings exceed credit limit.

### Part 4: Treasury, Fixed Assets & Depreciations (Scenarios 31-40)
31. **Payment Settlement Reconciliation**: Match payment gateway settlement batch against gross sales and merchant fee.
32. **Unmatched Bank Transaction Handling**: Quarantine unmatched bank entries in clearing accounts for manual review.
33. **Fixed Asset Capitalization Approval**: Capitalize qualified equipment purchase into `FIXED_ASSETS` register.
34. **Depreciation Idempotency**: Run straight-line monthly depreciation; ensure second execution does not double-post.
35. **Asset Disposal Accounting**: Record asset retirement, remove accumulated depreciation, and recognize gain/loss.
36. **Budget Approval Versioning**: Support draft, approval, locking, and variance reporting against actuals.
37. **Department Profit Calculation**: Compute GOP, RevPAR, and departmental contribution margin.
38. **USALI Mapping Version Integrity**: Generate USALI Rooms, F&B, and Undistributed operating statement.
39. **Intercompany Balancing**: Ensure intercompany receivable on Entity A matches intercompany payable on Entity B.
40. **Group Consolidation Elimination**: Eliminate reciprocal intercompany balances in group consolidated P&L.

### Part 5: Period Close, Tax, AI & Security (Scenarios 41-60)
41. **FX Source Provenance**: Record spot exchange rate source and timestamp for foreign currency transactions.
42. **Currency Revaluation**: Revalue foreign currency monetary balances at month-end per IAS 21.
43. **Financial Period Locking**: Block backdated journal postings into `HARD_CLOSED` accounting periods.
44. **Close Reopening Authorization**: Require dual Controller + GM sign-off to reopen a locked fiscal period.
45. **Trial Balance Reconciliation**: Assert $\sum \text{Debits} = \sum \text{Credits}$ across all active accounts.
46. **Balance Sheet Balancing**: Verify Assets = Liabilities + Equity.
47. **Tax Rule Effective Dates**: Apply jurisdiction tax slabs based on transaction date and supply type.
48. **Unauthorized Statutory Submission Denied**: Reject automated GST tax return submission without human sign-off.
49. **AI Financial Action Rejection**: Block AI models from autonomously posting journals or releasing payments.
50. **Duplicate Payment Release Prevention**: Prevent re-releasing an already approved/processed supplier payment.
51. **Financial Report Property Isolation**: Ensure Property A finance reports cannot leak data from Property B.
52. **Cross-Tenant Accounting Isolation**: Block tenant A from querying tenant B's chart of accounts or journals.
53. **Unauthorized Journal Export Blocked**: Enforce RBAC export restrictions on general ledger exports.
54. **Audit History Integrity**: Verify immutable audit log records for all financial approvals and reversals.
55. **Financial Restore Test**: Verify database restore maintains complete journal balance integrity.
56. **Concurrent Posting Stress Test**: Execute concurrent journal postings without deadlocks or balance corruption.
57. **Bank Statement CSV Import Security**: Sanitize bank CSV imports against formula injection attacks (`=CMD()`).
58. **Malicious Invoice Attachment Handling**: Scan and quarantine untrusted PDF/image invoice attachments.
59. **Historical Migration Opening Balance Correctness**: Verify opening balances match prior period trial balances.
60. **End-to-End Hotel Finance Close**: Execute full cycle: booking &rarr; deposit &rarr; night audit &rarr; POS &rarr; PO &rarr; AP &rarr; close.
