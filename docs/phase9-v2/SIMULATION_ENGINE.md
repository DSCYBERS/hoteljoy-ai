# Phase 9 V2 — Hotel Simulation Laboratory V2
## Branching Scenarios, Counterfactual Comparisons & Discrete-Event Simulator

### 1. Scenario Branching Architecture
Users can fork the current live twin snapshot into parallel branches:
- **`BASELINE`**: Verified live hotel state.
- **`BRANCH_A`**: What if 3 cleaners call in sick?
- **`BRANCH_B`**: What if 18 guests depart late (14:00 checkout)?
- **`BRANCH_C`**: Combined pressure test (late checkouts + staff shortage + plumbing outage).

### 2. Multi-Branch Comparative Outputs
The simulator computes comparative metrics across branches:
- Clean rooms ready at 15:00 deadline.
- Rooms at risk of delayed turnaround.
- Average cleaning minutes and overtime hours.
- Expected guest wait times at reception.
- Estimated financial cost delta (overtime pay, comp drinks).
- Clear watermark: `SIMULATION — NOT APPLIED TO HOTEL`.
