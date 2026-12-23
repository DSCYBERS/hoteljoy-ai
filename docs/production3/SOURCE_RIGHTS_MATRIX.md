# AI Hotel OS — White-Label Production 3.0: Source Rights & Redistribution Matrix

## 1. Source Licensing Matrix

| Provider Code | Provider Name | Credential Owner | Commercial Use | White-Label Display | Reseller Redistribution | Storage Allowed | Retention Policy |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `src_ticketmaster` | Ticketmaster Discovery API v2 | `PLATFORM_MANAGED` | ✅ Allowed | ✅ Allowed | ❌ **PROHIBITED** | ❌ Ephemeral only | `EPHEMERAL_CACHE_MAX_24H` |
| `src_predicthq` | PredictHQ Event Intelligence | `PLATFORM_MANAGED` | ✅ Allowed | ✅ Allowed | ❌ **PROHIBITED** | ✅ Aggregates | `AGGREGATE_METRICS_90D` |
| `src_incredible_india`| Incredible India Tourism Portal | `PUBLIC_OFFICIAL_FEED` | ✅ Allowed | ✅ Allowed | ✅ **ALLOWED** | ✅ Permitted | `UNRESTRICTED_ATTRIBUTED` |
| `src_tourism_data_portal`| India Tourism Statistics | `PUBLIC_OFFICIAL_FEED` | ✅ Allowed | ✅ Allowed | ✅ **ALLOWED** | ✅ Permitted | `ANNUAL_STATISTICS_ARCHIVE` |
| `src_open_meteo` | Open-Meteo Weather API | `PUBLIC_OFFICIAL_FEED` | ✅ Allowed | ✅ Allowed | ✅ **ALLOWED** | ❌ Ephemeral only | `EPHEMERAL_CACHE_6H` |
| `src_google_trends` | Google Travel Search Trends | `PLATFORM_MANAGED` | ✅ Allowed | ✅ Allowed | ❌ **PROHIBITED** | ✅ Scores only | `INDEX_SCORES_30D` |
| `src_official_venues`| Certified Venue Calendars | `PUBLIC_OFFICIAL_FEED` | ✅ Allowed | ✅ Allowed | ✅ **ALLOWED** | ✅ Permitted | `CALENDAR_SEASON_ARCHIVE` |

## 2. Enforcement Mechanics
- `SourceAdapterRegistry.checkSourceAccess`:
  - When `consumerType === "WHITE_LABEL_RESELLER"`, sources with `resellerRedistributionAllowed === false` are blocked with an explicit contractual restriction message.
  - Required attribution strings are preserved in all white-label themes; removing legally required attribution is blocked.
