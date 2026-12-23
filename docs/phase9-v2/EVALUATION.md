# Phase 9 V2 — AI Model Evaluation & Observability
## Continuous Verification, Calibration & Model Release Governance

### 1. Evaluated Dimensions
- **Predictive Accuracy:** MAE, WAPE, and prediction interval coverage across rolling 30-day windows.
- **Constraint Satisfaction:** Zero hard-constraint violations in produced schedules.
- **Recommendation Acceptance:** Tracking human approval rates (alerting if approval drops below 75%).
- **Shadow Mode Agreement:** Measuring concurrence between AI shadow proposals and actual supervisor decisions.

### 2. Model Lifecycle Stages
`EXPERIMENTAL` $\to$ `VALIDATED` $\to$ `SHADOW` $\to$ `PILOT` $\to$ `APPROVED` $\to$ `DEPLOYED` $\to$ `PAUSED` $\to$ `RETIRED`.
Promotion requires persistent evidence; automatic activation based solely on generated text is forbidden.
