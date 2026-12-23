# PHASE 10 V2 ACCEPTANCE TEST MATRIX (60 SCENARIOS)

### Part 1: Semantic Building Knowledge Graph (Scenarios 1-8)
1. **Node Creation & Hierarchy Validation**: Register property, building, floor, zone, room, equipment, and sensors with verified parentage.
2. **Topological Relationship Verification**: Establish `LOCATED_IN`, `SERVES`, `FEEDS`, `CONTROLS`, `MONITORS`, and `DEPENDS_ON` edges.
3. **Downstream Impact Analysis (`getImpactedArea`)**: Simulate AHU failure and assert exact set of impacted guest rooms and zones.
4. **Upstream Electrical Load Aggregation**: Calculate total aggregate submeter load feeding a given floor or air handling unit.
5. **Cyclic Dependency Prevention**: Ensure the graph validator rejects circular `FEEDS` loops (e.g., A feeds B feeds A).
6. **Room-to-Equipment Fast Lookup**: Query an individual guest room and retrieve all serving FCUs, VAVs, and power submeters.
7. **Spatial Metadata Consistency**: Verify floor elevation, gross square meters, and orientation attributes on spatial nodes.
8. **Graph Partition Isolation**: Confirm multi-property isolation—property A's topology cannot query or link to property B's nodes.

### Part 2: High-Integrity Telemetry Ingestion Pipeline (Scenarios 9-16)
9. **Canonical Envelope Parsing**: Parse valid telemetry batch with monotonic sequence numbers and timestamps.
10. **Telemetry Quality Scoring - VALID**: Accept and score standard in-range environmental reading as `VALID`.
11. **Telemetry Quality Scoring - OUT_OF_RANGE**: Flag room temperature of 85.0°C as `OUT_OF_RANGE` and quarantine reading.
12. **Telemetry Quality Scoring - STALE**: Detect flatline value across 12 consecutive polling cycles and score as `STALE`.
13. **Telemetry Quality Scoring - CLOCK_DRIFT**: Flag reading timestamp diverging by > 120s from gateway clock as `CLOCK_DRIFT`.
14. **Telemetry Quality Scoring - ANOMALOUS**: Flag instantaneous temperature jump exceeding physical slew rate as `ANOMALOUS`.
15. **Quarantine Filtering**: Assert quarantined readings are excluded from active HVAC control loops.
16. **Telemetry Batch Deduplication**: Detect duplicate batch IDs and discard retransmitted packets without double-counting.

### Part 3: Smart Building Digital Twin 3.0 (Scenarios 17-24)
17. **Real-Time State Synchronization**: Update twin zone state from incoming valid telemetry stream.
18. **Thermal Inertia Estimation**: Calculate zone thermal time constant $\tau$ based on temperature decay during setback.
19. **PMS Context Integration**: Reconcile PMS room status (`OCCUPIED` vs `VACANT`) and dynamically adjust target comfort envelope.
20. **Fault State Propagation**: Mark AHU supply fan failure and verify all downstream zones reflect `SERVICE_DEGRADED` in twin.
21. **Solar Heat Gain Computation**: Calculate solar radiation load on South-facing guest rooms based on solar altitude and azimuth.
22. **Internal Load Computation**: Incorporate guest occupancy count and active plug-load wattage into room heat balance.
23. **Forward Trajectory Simulation**: Simulate 4-hour temperature trajectory under planned pre-cooling profile.
24. **Multi-Property Twin Isolation**: Confirm digital twin state for Hotel Paris does not mix with Hotel Tokyo.

### Part 4: Continuous Commissioning Engine (AFDD) (Scenarios 25-32)
25. **Rule Cx-01 (Simultaneous Heat & Cool)**: Detect heating valve > 15% and cooling valve > 15% active simultaneously for > 10 min.
26. **Simultaneous Waste Calculation**: Compute wasted kWh and monetary cost from simultaneous heating and cooling.
27. **Rule Cx-02 (Stuck Outdoor Damper)**: Detect 0% commanded damper with mixed air tracking outdoor temp in extreme heat.
28. **Rule Cx-03 (Sensor Drift Detection)**: Detect > 2.0°C divergence between co-located temperature sensors over 48 hours.
29. **Rule Cx-04 (Manual Override Lockout)**: Flag continuous manual MAX COOL override active for > 24 hours without an override ticket.
30. **Rule Cx-05 (Chiller Short-Cycling)**: Detect > 6 compressor starts per hour and trigger urgent maintenance alarm.
31. **Commissioning Ticket Generation**: Automatically generate engineering work orders with root cause evidence.
32. **Cx Finding Auto-Resolution**: Automatically resolve commissioning finding when telemetry confirms fault is corrected.

### Part 5: IPMVP M&V Framework & Energy Baselines (Scenarios 33-40)
33. **Pre-Intervention Baseline Regression**: Compute OLS baseline regression coefficients ($\beta_0, \beta_1, \beta_2, \beta_3$) for CDD, HDD, Occupancy.
34. **Baseline Goodness-of-Fit Validation**: Verify $R^2 \ge 0.75$; flag baseline model if $R^2$ is insufficient.
35. **Weather & Occupancy Normalization**: Calculate adjusted baseline energy for reporting period using actual weather and room nights.
36. **IPMVP Option C Energy Savings**: Calculate net kWh savings ($E_{baseline, adj} - E_{actual}$) and verified cost savings.
37. **Statistical Uncertainty Bounds ($FS_{90}$)**: Compute fractional savings uncertainty at 90% confidence level.
38. **High-Uncertainty Flagging**: Attach warning flag if uncertainty exceeds 25% due to noisy data or small sample size.
39. **IPMVP Option B Submeter Verification**: Verify isolated chiller plant retrofit savings against dedicated electrical submeter.
40. **Multi-Tenant M&V Isolation**: Verify property A baseline data cannot be queried or contaminated by property B.

### Part 6: Virtual Commissioning Lab & Simulation (Scenarios 41-48)
41. **Virtual Lab Sandbox Creation**: Initialize virtual commissioning scenario isolated from live physical equipment.
42. **Thermodynamic Model Injection**: Load room envelope U-values, thermal mass, and weather profile into simulation engine.
43. **Pre-Cooling Policy Simulation**: Simulate dynamic pre-cooling between 03:00 - 06:00 and evaluate peak demand reduction.
44. **Guest Comfort Boundary Assertion**: Verify simulated room temperature never violates [20.0°C, 24.0°C] during occupied hours.
45. **Peak Shaving Tariff Optimization**: Evaluate cost savings under time-of-use (TOU) tiered electrical tariffs.
46. **Failure Mode Dry-Run**: Simulate chiller trip in virtual lab and determine time until critical temperature threshold is reached.
47. **Actuation Isolation Guarantee**: Verify Virtual Commissioning Lab generates ZERO physical network or fieldbus packets.
48. **Simulation Result Comparison**: Export side-by-side comparison of baseline vs optimized energy and comfort metrics.

### Part 7: Deterministic Device Command Safety Kernel (S0-S4) (Scenarios 49-55)
49. **S0 Read-Only Execution**: Execute S0 sensor read without approval requirements.
50. **S1 Low-Impact Autonomous Dispatch**: Execute S1 vacant room setback (+1.5°C) within pre-approved boundary.
51. **S2 Supervised Room Control**: Create S2 occupied room setpoint proposal and record human audit trail.
52. **S3 Central Plant Two-Person Rule**: Propose S3 chiller reset; verify execution is blocked until second authorized signature.
53. **S4 Life-Safety Hard Lockout (P0)**: Propose actuation on fire alarm panel or elevator; verify instant rejection `SECURITY_ALERT_LIFE_SAFETY_MUTATION_REJECTED`.
54. **Physical Safety Clamps & Rate Limiter**: Propose 15.0°C setpoint; verify kernel clamps to 18.0°C and limits rate of change to 1.5°C/hr.
55. **Nonce, TTL & Cloud Emergency Pause**: Verify rejection of expired command (> 300s TTL), replayed nonce, and trigger of emergency halt.

### Part 8: Global Fleet Infrastructure Intelligence & Orchestration (Scenarios 56-60)
56. **Normalized Fleet Benchmarking**: Compute kWh per Occupied Room Night (kWh/ORN) and peak kW/m² across multi-property portfolio.
57. **Guest PII Elimination in Fleet Streams**: Verify fleet telemetry records contain ZERO guest names, folio IDs, or payment details.
58. **Cross-Property Policy Distribution**: Roll out standardized eco-setback policy from headquarters to 10 fleet properties.
59. **Fleet Carbon Emission Tracking**: Calculate Scope 1 (natural gas) and Scope 2 (grid electricity) emissions with regional grid factors.
60. **Enterprise Infrastructure Health Summary**: Generate comprehensive fleet-wide physical infrastructure scorecard.
