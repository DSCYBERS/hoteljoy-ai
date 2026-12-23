# FINANCIAL API CONTRACTS SPECIFICATION

### 1. General Ledger Endpoints
- `GET /api/v1/finance/entities`: List legal accounting entities.
- `GET /api/v1/finance/chart-of-accounts`: Retrieve COA hierarchy and accounts.
- `GET /api/v1/finance/journals`: Query posted and draft journals by period / date.
- `POST /api/v1/finance/journals/drafts`: Create draft journal entry.
- `POST /api/v1/finance/journals/:id/post`: Post balanced journal entry.
- `POST /api/v1/finance/journals/:id/reverse`: Post reversing journal entry.
- `GET /api/v1/finance/trial-balance`: Generate debit/credit trial balance.

### 2. Procure-to-Pay Endpoints
- `GET /api/v1/procurement/requisitions`: Query department purchase requests.
- `POST /api/v1/procurement/requisitions`: Create new requisition with budget check.
- `GET /api/v1/procurement/purchase-orders`: List purchase orders.
- `POST /api/v1/procurement/purchase-orders`: Issue approved PO.
- `POST /api/v1/procurement/goods-receipts`: Log physical delivery.
- `POST /api/v1/finance/ap/invoices/match`: Execute 3-way matching and record AP.

### 3. Receivables & Treasury Endpoints
- `GET /api/v1/finance/ar/invoices`: Query corporate / agency invoices.
- `GET /api/v1/finance/ar/aging`: Query aged receivables (0-30, 31-60, 61-90, 90+).
- `POST /api/v1/finance/bank/import`: Upload and parse bank statement CSV.
- `POST /api/v1/finance/bank/reconcile`: Match bank statement against GL clearing.

### 4. Close & Reporting Endpoints
- `POST /api/v1/finance/close/:periodId/precheck`: Run close validation checklist.
- `POST /api/v1/finance/close/:periodId/lock`: Lock fiscal period.
- `GET /api/v1/finance/reports/usali-pnl`: Generate USALI departmental P&L.
- `GET /api/v1/finance/reports/balance-sheet`: Generate balance sheet.
- `GET /api/v1/finance/reports/consolidation`: Generate multi-property consolidated report.
