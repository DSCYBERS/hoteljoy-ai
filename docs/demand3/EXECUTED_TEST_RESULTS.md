# AI Hotel OS — Demand Intelligence 3.0: Executed Test Results

## 1. Test Suite Summary
Both Demand Intelligence test suites execute cleanly with 100% pass rates:

```
 RUN  v5.1.1 C:/Users/Divyansh/Downloads/hoteljoy-ai-main

 ✓ tests/demand-radar-intelligence.test.ts (13 tests) 29ms
 ✓ tests/demand-intelligence-v3.test.ts (10 tests) 48ms

 Test Files  2 passed (2)
      Tests  23 passed (23)
```

## 2. Test Coverage Breakdown

### `tests/demand-radar-intelligence.test.ts` (13/13 Passed)
1. **Source Adapter Registry**: Lists all active and commercially gated adapters with valid licensing.
2. **Geo Engine**: Validates city retrieval, coordinates, and distance attenuation calculations.
3. **Catchment Radius Validation**: Confirms 28 km radius includes Mahatma Mandir from Ahmedabad.
4. **Event Registry**: Verifies corroborated events, audience classification, and deduplication.
5. **Audience Taxonomy**: Validates ALOS, guest-per-room factors, and stay propensity splits.
6. **Ensemble Forecast Engine**: Verifies Model A (PMS) + Model B (Uplift) and 80-room capacity constraint.
7. **Quantile Intervals**: Verifies strict ordering: $P_{10} \le P_{50} \le P_{90}$.
8. **Feedback Calibration**: Confirms property capture share updates via momentum learning rate.
9. **City Metrics**: Confirms segregation between Observed PMS, Official Tourism, Search Interest, and Modeled Event Pressure.
10. **Revenue Recommender**: Validates actionable proposals and unapproved safeguards.
11. **RBAC Security Gate**: Confirms unauthorized roles cannot approve pricing proposals.
12. **Grounded AI Analyst**: Proves analyst cites verified URLs and provides structured responses.
13. **Cold Start Graceful Fallback**: Validates fallback to seasonal baseline when event feed is absent.

### `tests/demand-intelligence-v3.test.ts` (10/10 Passed)
1. **Knowledge Graph Snapshot**: Confirms graph generation with all 7 entity types.
2. **Knowledge Graph Topology**: Confirms distance attenuation weights `[0.05, 1.0]` and all relationship edges.
3. **Executive Daily Briefing**: Confirms answers to *"What could increase my hotel bookings in the next 30 days, why, and what can I do?"*.
4. **Decision Card Dismissal**: Validates persistence of card dismissal state.
5. **Neutral Scenario Simulation**: Validates zero delta when simulation levers are neutral.
6. **Positive Yield Expansion**: Confirms revenue uplift when attendance and rates increase moderately.
7. **Physical Capacity Limit**: Verifies booked rooms strictly capped at 80 rooms with excess demand assigned to spillover.
8. **Aggressive Risk Tier**: Confirms `AGGRESSIVE` alert when price surge exceeds +40%.
9. **Dilution Risk Tier**: Confirms `DILUTION_RISK` alert when rate discount exceeds -10%.
10. **Quantile Revenue Bounds**: Validates $P_{10} < P_{50} < P_{90}$ on simulated revenue projections.
