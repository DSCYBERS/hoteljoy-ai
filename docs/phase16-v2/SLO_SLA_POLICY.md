# Phase 16 V2: SLI/SLO Engine 2.0 & Contractual SLA Policies

## SLI Specification
An SLI is strictly defined as:
$$\text{SLI} = \frac{\text{Good Events}}{\text{Total Valid Events}} \times 100\%$$
- **Eligibility Filter**: Evaluates only active, non-maintenance production events.
- **Missing Data Handling**: If no telemetry events are recorded within a sampling window, the SLI is marked `INSUFFICIENT_SAMPLE`, never defaulted to 100%.

## Error Budget Policies
- Measurement windows: Rolling 7-day, 30-day, and 90-day intervals.
- Burn rate thresholds:
  - 1x Burn Rate: Steady state.
  - 2x Burn Rate: Ticket opened to service owner.
  - 14.4x Burn Rate: P2 alert (consuming 2% of budget in 1 hour).
  - 14.4x+ sustained: Deployment freeze policy engaged.

## Contractual SLA Clocks
- Calendar-aware timers evaluating working hours, weekends, public holidays, and timezones.
- Automated pause conditions during `AWAITING_CUSTOMER_ACTION` or approved maintenance windows.
- Invariant: Automated bot acknowledgments do NOT count as contractual human first response.
