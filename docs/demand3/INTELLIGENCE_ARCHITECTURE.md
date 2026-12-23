# AI Hotel OS — Demand Intelligence 3.0: System Architecture

```mermaid
flowchart TD
    subgraph INGESTION["1. Data Ingestion & Normalization Layer"]
        TM["Ticketmaster API"] --> ADAP["Source Adapter Registry"]
        PHQ["PredictHQ Data"] --> ADAP
        II["Incredible India OGDL"] --> ADAP
        VEN["Official Venues Scraper"] --> ADAP
        GT["Google Trends Travel Index"] --> ADAP
    end

    subgraph DEDUP["2. Deduplication & Corroboration Engine"]
        ADAP --> REG["Event Registry Service"]
        REG --> CORR["Corroboration & Confidence Scoring"]
        CORR --> AUD["Audience Hypothesis Classifier"]
    end

    subgraph GRAPH["3. Travel Knowledge Graph Topology"]
        AUD --> TKG["Travel Knowledge Graph"]
        GEO["GeoEngine (Catchment & Attenuation)"] --> TKG
        TKG --> REL["Entities: EVENT, VENUE, CITY, HOTEL, STAY_DATE, SEGMENT, RECOM"]
    end

    subgraph MODELS["4. Forecasting & Ensemble ML Engine"]
        PMS["PMS Baseline Booking Model (A)"] --> FORECAST["Demand Forecast Engine"]
        TKG --> FORECAST
        FORECAST --> CEIL["Physical Capacity Constraint (80 Rooms)"]
        CEIL --> QUANT["Quantile Intervals (P10 / P50 / P90)"]
    end

    subgraph DECISION["5. Actionable Decision & Human-in-the-Loop"]
        QUANT --> REC["Revenue Recommender Service"]
        REC --> CARDS["Decision Cards Service (Daily Briefing)"]
        REC --> SIM["Event-to-Revenue Simulator"]
        CARDS --> APPROVE["Human Approval Gate (RBAC)"]
        APPROVE --> PMS_OUT["OTA & PMS Rate Activation"]
    end
```

## Architectural Decoupling
1. **Model A (Baseline Demand)**: Derived from historical on-the-books (OTB) reservations, seasonal pickup curves, day-of-week trends, and lead-time decay.
2. **Model B (External Event Uplift)**: Evaluated through venue distance attenuation, nonlocal visitor propensity, and property capture shares.
3. **Physical Capacity Ceiling**: Final forecasted rooms cannot exceed hotel inventory (e.g. 80 rooms). Spillover demand is explicitly tracked as unmet market compression.
