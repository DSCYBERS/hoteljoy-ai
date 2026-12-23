# DOUBLE-ENTRY GENERAL LEDGER SPECIFICATION

### 1. General Ledger Engine Architecture
The General Ledger maintains immutable double-entry records.
- **JournalBatch**: Contains one or more balanced journal entries representing an operational transaction or batch run.
- **JournalEntry**: Transaction containing legal entity ID, property ID, business date, posting timestamp, currency, source reference, and line items.
- **JournalLine**: Single debit or credit line item. Amounts are stored in exact minor currency units (e.g. cents / paise) as integer values to guarantee zero rounding divergence:
  $$\sum \text{DebitLine.amountMinor} = \sum \text{CreditLine.amountMinor}$$

### 2. Chart of Accounts (COA) Hierarchy
Classifications:
- `ASSET`: Cash, Bank, Processor Clearing, Guest Receivables, Corporate Receivables, Inventory, Fixed Assets.
- `LIABILITY`: Guest Deposit Liability, Accounts Payable, Accrued Purchases, Tax Payable.
- `EQUITY`: Retained Earnings, Owner Capital.
- `REVENUE`: Room Revenue, Food Revenue, Beverage Revenue, Spa Revenue, Banquet Revenue.
- `COST_OF_SALES`: Food Cost, Beverage Cost, Operating Supplies.
- `OPERATING_EXPENSE`: OTA Commission, Labor/Housekeeping, Energy/Utilities, Maintenance, Payment Processing.

### 3. Journal State Lifecycle
`DRAFT` &rarr; `VALIDATING` &rarr; `APPROVED` &rarr; `POSTED` &rarr; `REVERSED`
- Posted entries are permanent. Edits in place are rejected with `IMMUTABLE_POSTED_JOURNAL_MUTATION_DENIED`.
- Reversals generate a paired journal referencing the original entry ID.
