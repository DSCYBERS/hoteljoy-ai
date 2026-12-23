# MULTI-CURRENCY & IAS 21 COMPLIANCE SPECIFICATION

### 1. Functional & Reporting Currencies
- **Functional Currency**: The primary economic currency of the hotel property (e.g. USD in New York, EUR in Paris, INR in Mumbai, JPY in Tokyo).
- **Transaction Currency**: The original currency of the transaction (e.g. guest pays in GBP, OTA settles in EUR).
- **Presentation Currency**: Group-level reporting currency (e.g. USD for multinational hotel management company).

### 2. FX Accounting Rules (IAS 21)
- Transactions recorded at spot rate on the date of transaction.
- Monetary assets and liabilities (bank balances, AR, AP) revalued at period-end spot rate.
- Unrealized foreign exchange gain/loss posted to `FX_GAIN_LOSS_UNREALIZED`.
- Realized differences on settlement posted to `FX_GAIN_LOSS_REALIZED`.
- Zero arbitrary exchange rates: rate source and observation timestamp strictly recorded.
