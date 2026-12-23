# FINANCIAL EVENT MAPPING SPECIFICATION

### 1. Business Events to Accounting Mappings
| Business Event | Source System | Debit Account | Credit Account | Timing / Trigger |
| :--- | :--- | :--- | :--- | :--- |
| **Guest Advance Deposit** | PMS / Payment Gateway | `CASH_AND_BANK` or `PAYMENT_PROCESSOR_CLEARING` | `GUEST_DEPOSIT_LIABILITY` | Upon payment gateway capture confirmation |
| **Room Night Consumed** | Night Audit Engine | `GUEST_RECEIVABLE` | `ROOM_REVENUE`, `TAX_PAYABLE` | During nightly audit execution for occupied rooms |
| **Deposit Applied to Folio** | Front Desk / Check-Out | `GUEST_DEPOSIT_LIABILITY` | `GUEST_RECEIVABLE` | Upon folio settlement checkout |
| **Restaurant POS Sale** | POS Terminal | `CASH_AND_BANK` or `GUEST_RECEIVABLE` (Room Charge) | `FOOD_REVENUE`, `BEVERAGE_REVENUE`, `TAX_PAYABLE` | Upon closing POS order |
| **OTA Commission Accrual** | OTA Channel Manager | `OTA_COMMISSION_EXPENSE` | `ACCOUNTS_PAYABLE` (OTA) | Upon reservation checkout or invoice receipt |
| **Goods Receipt (Stock)** | Inventory / Store | `INVENTORY` | `ACCRUED_UNBILLED_PURCHASES` | Upon physical receipt confirmation |
| **Supplier Invoice (Match)** | Accounts Payable | `ACCRUED_UNBILLED_PURCHASES` | `ACCOUNTS_PAYABLE` (Supplier) | Upon 3-way match approval |
| **Supplier Payment** | Treasury | `ACCOUNTS_PAYABLE` (Supplier) | `CASH_AND_BANK` | Upon bank release confirmation |
| **Asset Depreciation Run** | Depreciation Engine | `DEPRECIATION_EXPENSE` | `ACCUMULATED_DEPRECIATION` | Monthly period close run |
| **Corporate Billing** | Front Desk City Ledger | `CORPORATE_RECEIVABLE` | `GUEST_RECEIVABLE` | Folio transfer to corporate ledger |
