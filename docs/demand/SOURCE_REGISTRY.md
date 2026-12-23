# AI HOTEL OS — Demand Radar Internet Data Source Registry

**Engine Component:** `SourceAdapterRegistry` (`src/lib/demand/source-adapters.server.ts`)

---

## 1. Catalog of Supported Internet Data Adapters

| Provider Code | Provider Name | Primary Data Type | Auth Requirement | Cache TTL | Rate Limit | Production Status | License & Permitted Usage |
| :--- | :--- | :--- | :--- | :---: | :---: | :---: | :--- |
| **`src_ticketmaster`** | Ticketmaster Discovery API v2 | `VERIFIED_EVENT` | API_KEY | 24 Hours | 300 / min | 🟢 **ACTIVE** | Developer Portal terms. Display and caching permitted for 24h. No bulk offline resale. |
| **`src_predicthq`** | PredictHQ Intelligence | `EVENT_ATTENDANCE_ESTIMATE` | COMMERCIAL_CONTRACT | 12 Hours | 60 / min | 🟡 **COMMERCIALLY_GATED** | Enterprise commercial licensing required. Enriched accommodation impact features. |
| **`src_incredible_india`**| Incredible India Tourism Calendar | `OFFICIAL_TOURISM_STATISTIC`| PUBLIC_OPEN | 7 Days | 60 / min | 🟢 **ACTIVE** | Open Government Data License - India (OGDL). Attribution required. |
| **`src_tourism_data_portal`**| India Tourism Data Portal | `OFFICIAL_TOURISM_STATISTIC`| PUBLIC_OPEN | 30 Days | 120 / min | 🟢 **ACTIVE** | OGDL. Regional survey data showing annual domestic/foreign visits. |
| **`src_open_meteo`** | Open-Meteo Weather API | `WEATHER_SIGNAL` | PUBLIC_OPEN | 6 Hours | 1,000 / min | 🟢 **ACTIVE** | Attribution required or commercial plan. Weather disruption indicators. |
| **`src_google_trends`** | Google Trends Travel Search API | `SEARCH_TREND_INDEX` | API_KEY | 24 Hours | 60 / min | 🟡 **PENDING_CREDENTIALS** | Official early-access alpha API terms. Relative index only. |
| **`src_official_venues`** | Direct Venue & Bureau Feeds | `VERIFIED_EVENT` | PUBLIC_OPEN | 24 Hours | 60 / min | 🟢 **ACTIVE** | Official public schedules published by convention centers (Mahatma Mandir, JECC, Jio World). |

---

## 2. Ingestion & Scraping Compliance Rules

- **Zero Arbitrary Web Scraping:** Scraping of ticketing websites or deprecated endpoints (e.g. legacy Eventbrite endpoints) is strictly prohibited.
- **Attribution Enforcement:** Every public event rendered in the UI displays its originating provider and direct source link.
- **Cache Invalidation:** All event queries respect provider TTL boundaries, refreshing daily to capture cancellations and schedule changes.
