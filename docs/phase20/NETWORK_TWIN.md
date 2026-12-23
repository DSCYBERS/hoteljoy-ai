# Phase 20: Global Hospitality Network Intelligence — Network Digital Twin

### 1. Architectural Concept
The **Network Digital Twin** is an event-derived, time-aware projection of participating properties. It creates an operational overview across the portfolio without acting as an operational transactional database for room reservations or financial entries.

### 2. State Dimensions Monitored
```
┌────────────────────────────────────────────────────────────────────────┐
│                   PROPERTY DIGITAL TWIN PROJECTION                     │
├───────────────────┬────────────────────────────────────────────────────┤
│ Dimension         │ Monitored State & Quality Indicators               │
├───────────────────┼────────────────────────────────────────────────────┤
│ Capacity & Rooms  │ Total rooms, out-of-order, available, clean, dirty│
│ Occupancy & Pace  │ Today's occupancy, 7-day forecast, arrivals/deps  │
│ Operational Load  │ Open work orders, housekeeping backlog (hours)     │
│ Workforce State   │ On-duty count, shortage indicators, coverage ratio │
│ Energy & Carbon   │ Total kWh consumed today, peak kW, EUI index       │
│ Health & Alerts   │ Integration status, open incidents, degraded links │
└───────────────────┴────────────────────────────────────────────────────┘
```

### 3. Data Integrity & Trust Markers
Every observation in the Digital Twin includes:
- `canonicalSource`: Subsystem identifier (e.g., `pms_core_v1`, `iot_meter_v2`).
- `sourceVersion`: Entity version or sequential revision number.
- `observedAt`: ISO timestamp of actual physical or transactional event.
- `freshnessSeconds`: Lag between observation and twin ingestion.
- `trustStatus`: `VERIFIED`, `ESTIMATED`, `DEGRADED`, or `UNKNOWN`.
- `dataCutoff`: Cutoff timestamp beyond which observations are not incorporated.

Missing telemetry is explicitly marked as `UNKNOWN`, never synthesized or assumed to be 0 or 100%.
