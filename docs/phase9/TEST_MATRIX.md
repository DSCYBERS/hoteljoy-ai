# Phase 9 — Acceptance Test Matrix (40 Scenarios)
## Complete Test Specifications for Cognitive Hotel Intelligence & Autonomous Operations

01. Twin state matches canonical PMS.
02. Duplicate events do not alter state twice.
03. Twin rebuild restores correct projections.
04. Delayed events show stale-state warning.
05. Cross-tenant reads are rejected.
06. Room occupancy remains authoritative.
07. Simulations cannot write production records.
08. Simulation runs are reproducible.
09. Missing data produces limited-confidence output.
10. Forecast backtests prevent future leakage.
11. Staffing recommendations respect shifts.
12. Invalid room assignment is rejected.
13. Maintenance blocks cannot be bypassed.
14. Housekeeping suggestions respect readiness.
15. Kitchen recommendations do not modify KOT state.
16. Guest data remains access restricted.
17. AI cannot publish OTA rates.
18. AI cannot cancel bookings without approval.
19. Agent tools enforce allowlists.
20. Agent delegation cannot elevate privileges.
21. Approval requires correct role.
22. Stale approval cannot execute.
23. Duplicate execution is idempotent.
24. Approved action calls canonical service.
25. Failed action remains visible.
26. AI model outage preserves hotel operations.
27. Emergency pause blocks new autonomous writes.
28. Agents respect execution budgets.
29. Prompt injection attempts are rejected.
30. Source evidence is preserved.
31. Evaluation metrics are reproducible.
32. Feature flags isolate pilot hotels.
33. Shadow mode has zero business side effects.
34. Multi-property data isolation passes.
35. Worker restart preserves durable tasks.
36. API authorization tests pass.
37. Accessible UI workflows pass.
38. Mobile operational dashboards function.
39. Audit history is complete.
40. End-to-end approved automation works.
