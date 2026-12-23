# Phase 9 — Operational Workload & Risk Forecasting
## Time-Aware Predictions Without Future Data Leakage

### 1. Forecasting Domains
1. **Housekeeping Workload Forecasting:**
   - Computes expected dirty rooms based on scheduled departures, extended stays, and turnover cleaning times.
   - Calculates turnaround risk: probability that a room will not be ready by guest arrival time (15:00 standard).
2. **Predictive Maintenance:**
   - Evaluates equipment age, historical failure frequencies, and room downtime.
   - Identifies recurring component failures (e.g. PTAC AC units, mini-bar compressors) before guest complaints occur.
3. **Front Desk Queuing & Arrival Spikes:**
   - Estimates check-in processing duration and peak lobby congestion hours.
4. **F&B Kitchen Load Forecasting:**
   - Predicts breakfast and dinner service order volume based on guest counts, dietary tags, and room service history.

### 2. Temporal Hygiene & Anti-Leakage Invariants
- Forecast models observe strict cutoff timestamps (`asOfTime`).
- When backtesting a historical forecast (e.g. predicting Tuesday's arrivals using Monday's state), the model cannot access any event, cancellation, or walk-in that occurred after Monday 23:59:59.
- Models publish confidence intervals and explicit data lineage tags.
