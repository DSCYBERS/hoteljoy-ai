# AI Hotel OS — Demand Intelligence 3.0: Data Source Matrix

## 1. Overview
The Demand Intelligence 3.0 engine aggregates verified event, tourism, meteorological, and search signals from authorized internet sources. Every ingested record maintains strict provenance, confidence scoring, update cadences, and license boundaries.

## 2. Source Registry Matrix

| Provider Code | Provider Name | Category | Geographic Scope | Ingestion Protocol | Update Cadence | Confidence Floor | Commercial License / Terms |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `src_ticketmaster` | Ticketmaster Discovery API | Concerts, Sports, Arts | Global (US, UK, IN, EU) | REST / HTTPS Webhooks | Hourly | 0.90 | Commercial API License (Rate limit: 120/min) |
| `src_predicthq` | PredictHQ Intelligence Feed | Expos, Conferences, Holidays | Global (90+ Countries) | Scheduled Batch / Polling | Daily (02:00 UTC) | 0.92 | Enterprise Data License |
| `src_incredible_india` | Ministry of Tourism India Portal | Cultural & Heritage Festivals | India (National & States) | Public Open Data / RSS | Weekly | 0.95 | Open Government Data License (OGDL India) |
| `src_tourism_data_portal` | National Tourism Statistics Hub | Historical Inbound Footfalls | Multi-national | Periodic Data Pull | Monthly | 0.94 | Public Domain / CC-BY-4.0 |
| `src_open_meteo` | Open-Meteo Weather API | Weather Extremes & Precipitation | Global | On-Demand Forecast Query | 6 Hours | 0.85 | Non-Commercial / CC-BY 4.0 Attributed |
| `src_google_trends` | Google Travel Trends Index | Search Volume Spikes | City & State Level | Normalized Delta Search | Daily | 0.82 | Fair-Use Aggregated Indexing |
| `src_official_venues` | Certified Venue Catalogs | Convention & Stadium Schedules | City Corridors | Web Scraping & Direct Feeds | Real-Time / 12 Hours | 0.98 | Official Public Notices & Press Releases |

## 3. Deduplication & Provenance Engine
- **Unique Event Fingerprint**: `sha256(venueId + startDate + normalizedTitleSubstr)`
- **Multi-Source Corroboration**: When an event is detected by two or more independent sources, `isCorroborated` is set to `true`, boosting the confidence score by +0.05 (capped at 0.99).
- **Source Audit Trail**: Ingested records preserve `primarySourceProvider`, `sourceUrl`, `observationTimestamp`, and `lastVerifiedAt`.
