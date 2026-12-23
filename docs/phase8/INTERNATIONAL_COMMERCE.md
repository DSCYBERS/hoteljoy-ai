# Phase 8 — International Commerce & Multi-Currency Architecture
## FX Provenance, Currency Precision, Regional Tax Rules & Settlement Separation

### 1. Multi-Currency Transaction Processing

```mermaid
flowchart LR
    BookingCurrency["Guest Booking Currency (e.g. USD)"] --> FXRate["FX Conversion Record (ECB / OANDA Timestamped)"]
    FXRate --> AccountingCurrency["Hotel Base Currency (e.g. EUR / INR / JPY)"]
    AccountingCurrency --> SettlementRecord["Merchant Payout Settlement"]
```

### 2. Financial Integrity Rules

1. **Exact Cents & Zero-Decimal Currencies**:
   - Currencies like USD, EUR, GBP, AUD use 2 decimal places (stored in integer cents).
   - Zero-decimal currencies like JPY, KRW, VND are stored with precision 0 to prevent rounding artifacts.
   - 3-decimal currencies like KWD, BHD, OMR are supported with explicit subunit multipliers (1000).
2. **Immutable FX Provenance**:
   - Whenever an exchange rate conversion occurs, the platform records:
     - `sourceCurrency`
     - `targetCurrency`
     - `exchangeRate`
     - `rateSource` (e.g. `ECB_DAILY`, `OANDA_ENTERPRISE`, `FIXED_CONTRACT`)
     - `effectiveTimestamp`
     - `conversionId`
3. **Segregation of Platform SaaS Fees vs Hotel Guest Room Revenue**:
   - App subscription commissions and marketplace revenue shares are processed in a segregated platform merchant account.
   - Hotel guest room revenues are deposited directly into the hotel's merchant acquirer account.
