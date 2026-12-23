# Phase 9 — AI Evaluation & Model Observability
## Continuous Verification, Drift Detection & Shadow-Mode Testing

### 1. Evaluated Performance Metrics
- **Forecast Accuracy:** Mean Absolute Error (MAE) and Mean Absolute Percentage Error (MAPE) comparing predicted vs actual room turnarounds and check-in arrival times.
- **Turnaround Risk Precision:** Rate of false positives/negatives in flagging delayed cleanings.
- **Constraint Compliance Rate:** 100% adherence to staff shift bounds, union rules, and maintenance restrictions.
- **Action Approval Rate:** Ratio of human supervisor approvals vs rejections for Level 4 proposals.
- **Operational Drift:** Tracking degradation of recommendation acceptance over rolling 30-day windows.

### 2. Shadow-Mode & Canary Rollouts
- Before an autonomous model or optimization heuristic is permitted to execute Level 3 actions, it must operate in **Shadow Mode** for a configurable period (minimum 7 operational days).
- In shadow mode, the system records what actions it *would* have executed, allowing automated comparison against human supervisor actions.
