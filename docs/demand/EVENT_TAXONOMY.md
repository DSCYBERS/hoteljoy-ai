# AI HOTEL OS — Demand Radar Event Taxonomy & Ingestion Lifecycle

**Engine Component:** `EventRegistryService` (`src/lib/demand/event-registry.server.ts`)

---

## 1. Event Classification Categories

Every discovered event is mapped to one of 16 standardized categories:
- `TRADE_EXHIBITION`: High corporate delegate and exhibitor demand, multi-night stays.
- `BUSINESS_CONFERENCE`: Executive delegates, keynote speakers, midweek stays.
- `TECHNOLOGY_EVENT`: Software/cloud developers, SaaS buyers, high ADR willingness.
- `SPORTS`: Stadium matches and tournaments, high volume peaks, short ALOS.
- `CONCERT` & `MUSIC_FESTIVAL`: Entertainment fans and production crews, weekend peaks.
- `CULTURAL_FESTIVAL` & `TOURISM_FESTIVAL`: Regional celebrations, domestic leisure tourists.
- `RELIGIOUS_FESTIVAL`: Pilgrims and visiting families, holiday stays.
- `EDUCATION`: Academic conferences, university convocations, visiting families.
- `MEDICAL_CONFERENCE`: Healthcare professionals, pharmaceutical exhibitors.
- `ARTS_THEATRE`, `GOVERNMENT_EVENT`, `COMMUNITY_EVENT`, `WEDDING_INDUSTRY`, `OTHER`.

---

## 2. Ingestion, Normalization & Deduplication Flow

```mermaid
flowchart TD
  Src["Internet Source (Ticketmaster / Venue API)"] --> Fetch["Ingestion Worker"]
  Fetch --> Norm["Field Normalization & Geocoding"]
  Norm --> Dedup{"Check Existing Venue & Date"}
  Dedup -->|Match Found| Corroborate["Corroborate Record & Add Source URL"]
  Dedup -->|New Record| Classify["Run Audience Classifier"]
  Classify --> Hypotheses["Generate Stay Propensity & ALOS Hypotheses"]
  Hypotheses --> Persist["Persist to Event Registry"]
  Persist --> Notify["Emit Event Discovered Alert"]
```

- **Deduplication Key:** A record matching the same `venueId` on the same date window with overlapping title is corroborated rather than inserted twice.
- **Status Lifecycle:** `ANNOUNCED` → `CONFIRMED` → `POSTPONED` / `CANCELLED` → `COMPLETED`.
