# AI HOTEL OS — Demand Radar Audience Travel Intelligence

**Engine Component:** `EventRegistryService.classifyAudience` (`src/lib/demand/event-registry.server.ts`)

---

## 1. Audience Segments & Travel Behavior Matrix

The engine models aggregate travel purposes to predict hotel stay patterns without profiling individual attendees:

| Audience Segment | Target Event Categories | Stay Propensity | Avg Length of Stay (ALOS) | Guests / Room | Behavior Profile |
| :--- | :--- | :---: | :---: | :---: | :--- |
| **`BUSINESS_DELEGATES`** | Conferences, Summits, Exhibitions | **85%** | **2.8 Nights** | **1.1** | Midweek arrivals (Tue–Thu), single corporate occupancy, low rate sensitivity. |
| **`EXHIBITORS`** | Trade Exhibitions, Industry Expos | **95%** | **4.0 Nights** | **1.2** | Extended lead-in and lead-out for booth setup/dismantling. |
| **`CONFERENCE_SPEAKERS`** | Academic, Medical, Tech Summits | **90%** | **2.5 Nights** | **1.0** | VIP guest services, airport transfer requirements, high ADR rooms. |
| **`CONCERT_FANS`** | Music Festivals, Stadium Concerts | **45%–55%** | **1.4 Nights** | **2.2** | High weekend double-occupancy, late check-in, event-night surge. |
| **`SPORTS_FANS`** | IPL Cricket, Football Tournaments | **50%–70%** | **1.5 Nights** | **2.3** | High volume compressed demand; sensitive to venue transit accessibility. |
| **`CULTURAL_VISITORS`** | Festivals (Uttarayan, Sunburn, Pushkar) | **70%–85%** | **2.5 Nights** | **2.4** | Leisure couples and groups, high ancillary dining and rooftop revenue. |
| **`VISITING_FAMILIES`** | Convocations, Cultural Fairs | **65%** | **3.0 Nights** | **2.8** | Multi-bed family suite demand, leisure amenities, weekend focus. |

---

## 2. Privacy & Compliance Guarantees

1. **Zero Individual Profiling:** No personally identifiable information (PII) of ticket buyers is ever collected, scraped, or inferred.
2. **Aggregate Calibration:** All audience share percentages are aggregate hypotheses based on published organizer data and tourism surveys.
3. **Transparent Evidence Labels:** Every audience hypothesis displays its underlying evidence source (e.g. *"Historic convention bureau delegate survey calibration"*).
