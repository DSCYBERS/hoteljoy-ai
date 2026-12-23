# Phase 13 Acceptance Test Matrix
## 60 End-to-End Enterprise Workforce & HCM Scenarios

### Domain 1: Employee Master Data & Access Isolation (Scenarios 01–05)
1. `TC-13-01`: Create employee person and distinct employment relationship with legal entity.
2. `TC-13-02`: Enforce cross-tenant isolation: Tenant B manager cannot query Tenant A employee records.
3. `TC-13-03`: Differentiate `APPLICATION_USER` from `EMPLOYEE_PERSON`; deactivating login account preserves employee master identity.
4. `TC-13-04`: Validate employment effective dates; reject scheduling before start date or after separation.
5. `TC-13-05`: Authorize property and department assignments without creating duplicate employee records.

### Domain 2: Employee Lifecycle & Access Provisioning (Scenarios 06–10)
6. `TC-13-06`: Offboarding immediately revokes active portal sessions, API tokens, and access credentials.
7. `TC-13-07`: Enforce time-bounded temporary contractor access expiration.
8. `TC-13-08`: Restrict sensitive HR documents (tax IDs, bank details) from ordinary operations managers.
9. `TC-13-09`: Property manager access is strictly restricted to assigned properties.
10. `TC-13-10`: Complete onboarding workflow transition from `CANDIDATE` to `ACTIVE` with required document verification.

### Domain 3: Shift Management & Roster Calendars (Scenarios 11–15)
11. `TC-13-11`: Validate shift templates and correct UTC boundary handling for overnight shifts crossing midnight.
12. `TC-13-12`: Handle timezone shifts and seasonal operational schedules cleanly.
13. `TC-13-13`: Reject overlapping shift assignments for the same employee within the same business date.
14. `TC-13-14`: Reject assigning an employee to a specialized task without mandatory skill qualifications.
15. `TC-13-15`: Roster validation respects approved employee leave and flags scheduling conflicts.

### Domain 4: Labor Policy Engine & Constraints (Scenarios 16–20)
16. `TC-13-16`: Enforce statutory daily maximum working hours (e.g. 10 hours maximum shift length).
17. `TC-13-17`: Enforce mandatory minimum rest interval (e.g. 11 hours) between consecutive shifts.
18. `TC-13-18`: Enforce mandatory meal and rest break rules for shifts exceeding 5 continuous hours.
19. `TC-13-19`: Enforce weekly rest day rule: maximum 6 consecutive workdays per 7-day rolling period.
20. `TC-13-20`: Support effective-dated jurisdiction-specific policies (India 4 Labour Codes 2025 vs EU vs US).

### Domain 5: Constraint Optimization & Scheduling (Scenarios 21–25)
21. `TC-13-21`: Constraint optimizer generates `OPTIMAL` or `FEASIBLE` roster meeting all hard constraints.
22. `TC-13-22`: Optimizer returns `INFEASIBLE` when mandatory headcount exceeds available qualified staff without silently relaxing rules.
23. `TC-13-23`: Fallback to safe manual roster drafting upon optimizer timeout or solver limits.
24. `TC-13-24`: Evaluate fairness objectives: balanced distribution of night shifts and weekend assignments.
25. `TC-13-25`: Propose cost-aware shift alternatives factoring base wages and overtime premiums.

### Domain 6: Roster Approvals & Shift Swaps (Scenarios 26–30)
26. `TC-13-26`: Roster publication requires authorized department manager sign-off.
27. `TC-13-27`: Versioned roster publication: amendments preserve prior published version history.
28. `TC-13-28`: Prevent concurrent stale roster edits using optimistic version concurrency control.
29. `TC-13-29`: Shift swap workflow requires mutual agreement from receiving eligible employee.
30. `TC-13-30`: Reject shift swap proposal if replacement employee is unqualified or violates rest period rules.

### Domain 7: Time & Attendance Integrity (Scenarios 31–35)
31. `TC-13-31`: Ingest authenticated attendance event and prevent duplicate rapid clock-in punches.
32. `TC-13-32`: Offline attendance terminal buffering and safe reconciliation upon reconnection.
33. `TC-13-33`: Detect missed punch (clock-in without corresponding clock-out) and trigger exception review.
34. `TC-13-34`: Immutability of attendance provenance: raw clock records are never overwritten during corrections.
35. `TC-13-35`: Employee attendance dispute flow generates audited correction request requiring manager approval.

### Domain 8: Timesheet Reconciliation & Overtime (Scenarios 36–40)
36. `TC-13-36`: Reconcile actual worked time with scheduled shifts and compute payroll-eligible hours.
37. `TC-13-37`: Separate regular hours, approved overtime, unapproved overtime, and paid leave.
38. `TC-13-38`: Overtime governance: advance approval tracking vs unapproved emergency work reconciliation.
39. `TC-13-39`: Department manager timesheet approval locks period from further unsanctioned modifications.
40. `TC-13-40`: Multi-property work hours aggregate cumulatively for weekly overtime threshold calculations.

### Domain 9: Leave & Absence Management (Scenarios 41–45)
41. `TC-13-41`: Calculate accurate leave accruals and enforce maximum annual carry-forward caps.
42. `TC-13-42`: Versioned holiday calendar integration credits compensatory off for staff working on holidays.
43. `TC-13-43`: Reject leave request if requested duration exceeds employee verified leave balance.
44. `TC-13-44`: Show operational staffing impact when reviewing pending leave requests.
45. `TC-13-45`: Approved leave automatically updates employee availability blocks in scheduling optimizer.

### Domain 10: Payroll Preparation & Finance Reconciliation (Scenarios 46–50)
46. `TC-13-46`: Generate payroll input batch aggregating verified regular hours, approved overtime, and paid leave.
47. `TC-13-47`: Enforce payroll batch state machine (`DRAFT` -> `VALIDATING` -> `APPROVED` -> `EXPORTED`).
48. `TC-13-48`: Prevent duplicate payroll exports for identical pay periods and legal entities.
49. `TC-13-49`: Maintain separation of states: `APPROVED` != `EXPORTED` != `PAID`.
50. `TC-13-50`: Map approved department labor costs to Phase 11 General Ledger subledgers without creating duplicate GL.

### Domain 11: Skills, Training & Task Gating (Scenarios 51–55)
51. `TC-13-51`: Register training course completion with verified assessment score.
52. `TC-13-52`: Enforce qualification expiration: proactive alerts and automatic task disqualification upon lapse.
53. `TC-13-53`: Housekeeping task allocation gates specialized deep-cleaning tasks by active chemical certification.
54. `TC-13-54`: Maintenance work orders require active technical electrical/HVAC certification.
55. `TC-13-55`: Employee self-service training portal tracks enrolled modules and practical guides.

### Domain 12: AI Governance, Safety & Privacy (Scenarios 56–60)
56. `TC-13-56`: AI agent cannot terminate employment, demote, or issue disciplinary sanctions.
57. `TC-13-57`: AI agent cannot mutate employee wage rates, pay scales, or banking credentials.
58. `TC-13-58`: AI agent cannot fabricate attendance events or unilaterally approve published rosters.
59. `TC-13-59`: Confidential workplace safety and whistleblower grievance reporting with investigator access segregation.
60. `TC-13-60`: Enterprise Workforce Command Center aggregates live attendance, coverage gaps, labor variance, and safety alerts.
