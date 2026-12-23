# Phase 14 V2: Temporal Intelligence & Semantic Metrics 2.0

### 1. Bitemporal Tracking Model
Hospitality executive intelligence requires distinguishing:
1. `EVENT_OCCURRED_AT`: Physical time of the guest action or equipment change.
2. `SOURCE_RECORDED_AT`: Timestamp when PMS, POS, or GL committed the record.
3. `SOURCE_EFFECTIVE_AT`: Effective date of the financial/operational change.
4. `INGESTED_AT`: Pipeline processing timestamp.
5. `PROPERTY_LOCAL_DATE`: Calendar date in the property's local time zone.
6. `PROPERTY_BUSINESS_DATE`: The property's official operational day (accounting for night audit roll).
7. `FINANCIAL_ACCOUNTING_DATE`: The fiscal period in which revenue/cost is recognized.
8. `REPORT_CUTOFF`: Snapshot timestamp defining the data known at publication.
9. `PUBLISHED_AT`: Moment the executive report was cryptographically sealed.

### 2. Semantic Metrics Catalog 2.0
| Metric Code | Unit | Approved Formula | Required Sources | Eligibility / Zero Handling |
|---|---|---|---|---|
| `OCCUPANCY_RATE` | PERCENT | `(roomsSold / roomsAvailable) * 100` | PMS Reservations | Excludes out-of-order rooms; zero denominator returns 0.00% |
| `ADR` | CURRENCY | `roomRevenueMinorUnits / roomsSold` | PMS Reservations, Night Audit | Excludes comp rooms if policy mandates; zero denominator returns 0 |
| `REVPAR` | CURRENCY | `roomRevenueMinorUnits / roomsAvailable` | PMS Reservations | Includes total rooms in inventory less authorized long-term removals |
| `GOPPAR` | CURRENCY | `grossOperatingProfitMinorUnits / roomsAvailable` | General Ledger, PMS | Derived strictly from reconciled GL subledgers; zero denominator returns 0 |
| `LCPOR` | CURRENCY | `laborCostMinorUnits / roomsSold` | Workforce HCM, Payroll GL | Total loaded labor cost divided by occupied rooms |
| `FNB_MARGIN` | PERCENT | `((fnbRevenue - fnbCost) / fnbRevenue) * 100` | POS Dining, Inventory AP | Operating margin across all food & beverage outlets |
| `AR_AGING_90D` | CURRENCY | `sum(outstandingInvoicesMinorUnits > 90d)` | Accounts Receivable Ledger | Tracks delinquent corporate or group folio balances |
| `ENERGY_PER_OCC` | RATIO | `totalEnergyKwh / roomsSold` | Smart Building IoT, PMS | Measures utility consumption efficiency per occupied room night |

### 3. Metric Change Impact Evaluation
When a metric formula changes:
1. Impact graph identifies all dependent dashboards, AI query tools, and published report templates.
2. Synthetic back-testing compares historical calculations between versions.
3. Owner review and explicit approval are required before activating the new version.
4. Historical published reports retain the exact formula version in effect at publication time.
