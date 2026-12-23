# Phase 16: Multi-Property Fleet Health & Telemetry Scoring

## Health Telemetry Model
Every hotel in the fleet broadcasts continuous telemetry signals aggregated into real-time health snapshots:

### Metrics & Scoring Algorithms
- **Latency Score (0-100)**: P95 API response times (<200ms = 100, 200-500ms = 80, >1000ms = 40).
- **Error Rate Score (0-100)**: 5xx server HTTP error percentage (<0.01% = 100, 0.1% = 85, >1.0% = 20).
- **Database & Queue Sync Lag (0-100)**: Replication and event backlog lag (<1s = 100, <5s = 85, >30s = 30).
- **Edge Gateway Connectivity (0-100)**: Heartbeat freshness of local hotel IoT controllers.
- **Overall Health Score**: Weighted aggregate:
  $$\text{Health Score} = 0.35 \times \text{Latency} + 0.35 \times \text{ErrorRate} + 0.15 \times \text{SyncLag} + 0.15 \times \text{EdgeConnectivity}$$

## Severity Thresholds & Anomaly States
- **HEALTHY (Score >= 90)**: Normal steady state operations.
- **WARNING (Score 75 - 89)**: Telemetry jitter or transient connection blips.
- **DEGRADED (Score 50 - 74)**: Integration retry accumulation or localized gateway outage.
- **CRITICAL (Score < 50)**: Active outage affecting check-in or payment capture.
