# Phase 16 V2: Predictive Capacity & Operations FinOps 2.0

## Empirical Unit Cost Model
Cost attribution reflects real metered resource utilization across 4 dimensions:
1. `COMPUTE`: API requests and asynchronous queue worker hours.
2. `DATABASE_IOPS_STORAGE`: Active schema storage, WAL writes, and read/write IOPS.
3. `MESSAGE_BANDWIDTH`: Outbound webhook traffic and event bus bytes.
4. `AI_TOKENS`: Measured input and output tokens consumed by guest and staff AI tools.

## Capacity Forecasting
- 30-day and 90-day predictive regression models forecast IOPS, RPS, and storage requirements ahead of peak holiday surges.
- Establishes proactive scaling recommendations to prevent throttling without wasteful over-provisioning.
