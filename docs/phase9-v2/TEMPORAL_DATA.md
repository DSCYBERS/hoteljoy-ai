# Phase 9 V2 — Temporal Data Model & Anti-Leakage
## Effective Timestamps, As-Of Queries & Forecast Hygiene

### 1. Multi-Dimensional Temporal Metadata
Every event and projected record stores:
- `eventTime`: Wall-clock time when the physical or operational action took place.
- `recordedTime`: System ingestion timestamp.
- `propertyBusinessDate`: Operational business date according to hotel timezone (e.g. shifts rolling at 04:00).
- `effectiveStart` / `effectiveEnd`: Temporal validity boundaries.
- `snapshotAsOf`: Precise historical cutoff time for simulation inputs.
- `forecastCutoff`: Data cutoff for training and serving predictive models.

### 2. Feature Leakage Prevention
Backtesting evaluation engines strictly mask all records timestamped after `forecastCutoff`. Any attempt by an analytical worker to read events beyond the cutoff generates a `FeatureLeakageViolation` error.
