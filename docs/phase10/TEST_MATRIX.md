# Phase 10 — Acceptance Test Matrix (50 Scenarios)
## Complete Test Specifications for Hotel Edge Gateway, Building Systems & Fleet Intelligence

01. Edge gateway registers with unique cryptographic identity.
02. Gateway health heartbeat and telemetry reporting works.
03. BACnet protocol telemetry decoder accurately maps HVAC registers.
04. MQTT telemetry broker ingests environmental sensor packets.
05. Power meter telemetry tracks real-time active power (kW) and energy (kWh).
06. Water flow meters detect continuous micro-leaks (>0.5 L/min for 6 hours).
07. HVAC temperature commands strictly clamp within physical safety bounds (18°C - 28°C).
08. Rate-of-change delta limiter prevents thermal stress (>1.5°C/hour rejected).
09. Guest manual thermostat override takes immediate absolute precedence.
10. Unoccupied room setbacks apply when room is confirmed vacant by Digital Twin.
11. Pre-cooling or pre-heating triggers based on verified guest arrival ETA.
12. Maintenance-blocked rooms automatically default to eco-preservation mode.
13. Life-safety fire alarm panel integration is strictly read-only.
14. Emergency egress door latch write commands are blocked with security violation.
15. Elevator car control commands are rejected by gateway safety kernel.
16. Unsigned device actuation commands are rejected by the gateway.
17. Actuation command with invalid or expired cryptographic signature is rejected.
18. Expired command (>5 min TTL) is rejected by edge gateway.
19. Replayed command with duplicate or stale nonce is rejected.
20. High-risk equipment modifications require human approval proposal.
21. Offline network disconnection triggers local store-and-forward buffering.
22. Telemetry buffered during 48-hour network outage is safely preserved.
23. Gateway reconnection replays buffered telemetry without data loss.
24. Expired actuation commands queued during offline outage are dropped on reconnect.
25. Edge gateway certificate rotation succeeds without dropping live telemetry.
26. Abnormal baseline power consumption in vacant room generates energy alert.
27. Chiller plant coefficient of performance (COP) degradation is detected.
28. Air filter static pressure drop flags replacement work order.
29. Motor vibration anomaly flags predictive bearing overhaul.
30. Scope 1 direct emissions calculation matches fuel/gas consumption.
31. Scope 2 location-based electricity emissions calculate with regional emission factor.
32. Resource sustainability report includes cryptographic telemetry provenance.
33. Multi-property fleet dashboard aggregates metrics across authorized properties.
34. Fleet benchmarking normalizes energy by occupied room nights (kWh/ORN).
35. Cross-tenant fleet query strictly isolates hotel properties by tenant ID.
36. Fleet operational AI identifies best-in-class HVAC setback policy across fleet.
37. Cross-property policy recommendation does not leak guest PII.
38. Scoped emergency stop halts physical device commands across entire property.
39. Scoped emergency stop halts commands targeted to specific equipment category.
40. Emergency stop release restores authorized policy operations.
41. Gateway firmware update verification enforces SHA-256 integrity check.
42. Local edge gateway container restart recovers pending device registry state.
43. BACnet/IP device communication timeout is logged and marked degraded.
44. Modbus RTU serial gateway bridge decodes chiller telemetry.
45. Digital Twin 2.0 room state updates when physical sensor reports climate excursion.
46. Two-person rule is enforced for central chiller plant shutdown command.
47. Edge gateway rejects unauthenticated local network configuration requests.
48. Energy optimization calculates verified monetary savings against baseline.
49. Regression test: Phase 1-9 core services and tests remain 100% operational.
50. Full physical device lifecycle: telemetry -> anomaly -> proposal -> approval -> signed dispatch -> actuation -> verification.
