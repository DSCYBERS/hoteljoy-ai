# Phase 12 V2 Ultimate Acceptance Test Matrix
## 60 End-to-End Enterprise Acceptance Scenarios

### Domain 1: Guest Identity & Trust Graph (Scenarios 1–5)
1. `TC-12V2-01`: Register guest portal account with WebAuthn/Passkey credential and verify identity trust node creation.
2. `TC-12V2-02`: Link multiple stay reservations across different properties under unified `CRM_GUEST_PROFILE`.
3. `TC-12V2-03`: Associate corporate travel manager as `AUTHORIZED_PAYER` with restricted spend ceiling.
4. `TC-12V2-04`: Enforce zero-trust boundary: unauthenticated user cannot query guest profile or reservation details.
5. `TC-12V2-05`: Suspend malicious identity node and verify immediate termination of all active session tokens.

### Domain 2: Booking Claiming & Anti-Enumeration (Scenarios 6–10)
6. `TC-12V2-06`: Successfully claim reservation using confirmation code, last name, and SMS OTP verification.
7. `TC-12V2-07`: Reject claim attempt with invalid last name with generic error message preventing user enumeration.
8. `TC-12V2-08`: Rate limiter locks out IP and client fingerprint after 5 failed claim attempts within 15 minutes.
9. `TC-12V2-09`: One-time cryptographic invitation link claims booking seamlessly without manual credential entry.
10. `TC-12V2-10`: Reject expired or replayed cryptographic invitation token.

### Domain 3: Family, Group & Companion Delegated Access (Scenarios 11–15)
11. `TC-12V2-11`: Primary booker issues companion invitation for family member with scoped permissions (`REQUEST_KEY`, `ORDER_SERVICES`).
12. `TC-12V2-12`: Companion accepts invitation; companion identity node linked to stay with granted scopes.
13. `TC-12V2-13`: Enforce room occupancy cap: prevent issuing companion invites beyond physical room capacity.
14. `TC-12V2-14`: Primary booker revokes companion access; companion digital key is revoked immediately while primary key remains active.
15. `TC-12V2-15`: Companion attempt to view main folio or initiate checkout is blocked with authorization error.

### Domain 4: Guest Journey State Machine & Timeline Projection (Scenarios 16–20)
16. `TC-12V2-16`: Derive initial `PRE_ARRIVAL` stage from upcoming confirmed booking at T-72 hours.
17. `TC-12V2-17`: Detect missing passport upload and project `IDENTITY_PENDING` stage with actionable blocker card.
18. `TC-12V2-18`: Complete identity verification; transition stage to `CHECK_IN_PENDING`.
19. `TC-12V2-19`: PMS room marked clean and inspected; transition stage to `IN_HOUSE` and activate digital key.
20. `TC-12V2-20`: Timeline reflects real-time status updates without polling or state corruption.

### Domain 5: Predictive Arrival Readiness & Housekeeping Risk (Scenarios 21–25)
21. `TC-12V2-21`: Assess arrival readiness as `READY_FOR_CHECKIN` when room is inspected and climate is pre-conditioned.
22. `TC-12V2-22`: Flag arrival readiness as `ON_TRACK` when housekeeping turnaround completes ahead of guest ETA.
23. `TC-12V2-23`: Flag arrival readiness as `AT_RISK` when housekeeping is delayed past guest scheduled arrival window.
24. `TC-12V2-24`: Auto-trigger priority housekeeping dispatch when VIP arrival is flagged `AT_RISK`.
25. `TC-12V2-25`: Provide front desk supervisor with clean candidate rooms for 1-click arrival reassignment.

### Domain 6: Digital Access Trust Engine & Key Security (Scenarios 26–30)
26. `TC-12V2-26`: Issue encrypted mobile digital key payload to verified primary guest upon room readiness.
27. `TC-12V2-27`: Prevent key issuance if identity verification is incomplete or folio deposit is unpaid.
28. `TC-12V2-28`: Reconcile digital keys upon PMS room move: revoke old room key and issue new room key seamlessly.
29. `TC-12V2-29`: Revoke digital key immediately across all mobile devices upon checkout completion.
30. `TC-12V2-30`: Truthful degradation: display `DIGITAL_KEY_UNAVAILABLE` and kiosk RFID pickup QR when lock gateway is offline.

### Domain 7: Two-Step Service Commerce & Quoting (Scenarios 31–35)
31. `TC-12V2-31`: Generate service quote with exact minor-unit pricing, modifier surcharges, and local taxes.
32. `TC-12V2-32`: Hold inventory capacity during quote validity window (15 minutes).
33. `TC-12V2-33`: Prevent order execution using an expired service quote; require quote refresh.
34. `TC-12V2-34`: Confirm quote explicitly; post order to POS/KDS and charge line item to guest room folio.
35. `TC-12V2-35`: Handle companion spending cap: block quote confirmation if total exceeds authorized allowance.

### Domain 8: Multi-Department Service Handoffs (Scenarios 36–40)
36. `TC-12V2-36`: Create multi-department service workflow for VIP celebration package (Concierge -> Housekeeping -> F&B).
37. `TC-12V2-37`: Dispatch step 1 to Concierge; mark completed and automatically advance to Housekeeping step 2.
38. `TC-12V2-38`: Halt downstream workflow and escalate alert to Duty Manager if Housekeeping step encounters a blocker.
39. `TC-12V2-39`: Track all multi-department step timestamps, assigned staff, and completion SLAs.
40. `TC-12V2-40`: Expose guest-facing progress indicators without disclosing internal staff comments or dispatch notes.

### Domain 9: AI Concierge Multi-Agent Network & Confirmation Gate (Scenarios 41–45)
41. `TC-12V2-41`: Supervisor routes arrival question to `ArrivalAssistant` and returns helpful directions.
42. `TC-12V2-42`: `DiningAssistant` filters room service menu by dietary preferences (vegan, gluten-free).
43. `TC-12V2-43`: Prompt injection defense blocks adversarial attempts to bypass hotel policies or alter room rates.
44. `TC-12V2-44`: AI Concierge generates explicit Confirmation Card for paid room service orders instead of executing directly.
45. `TC-12V2-45`: Escalate guest sentiment to human staff when complaint or service dissatisfaction is detected.

### Domain 10: Omnichannel Messaging & WhatsApp Compliance (Scenarios 46–50)
46. `TC-12V2-46`: Allow free-form two-way conversational messaging within WhatsApp 24-hour customer service window.
47. `TC-12V2-47`: Enforce approved business template messaging when communicating outside 24-hour window.
48. `TC-12V2-48`: Progress message through delivery state machine (`QUEUED` -> `PROVIDER_SUBMITTING` -> `DELIVERED` -> `READ`).
49. `TC-12V2-49`: Automatically fail over to SMS when WhatsApp message delivery fails or times out.
50. `TC-12V2-50`: Strictly isolate internal staff coordination notes from guest-facing chat stream.

### Domain 11: Express Checkout 2.0 & Reconciliation (Scenarios 51–55)
51. `TC-12V2-51`: Express checkout precheck verifies clean room inspection, zero open orders, and zero outstanding balance.
52. `TC-12V2-52`: Block express checkout if there are pending kitchen or laundry orders in preparation.
53. `TC-12V2-53`: Automatically charge pre-authorized card on file for pending folio balance during checkout.
54. `TC-12V2-54`: Handle payment gateway timeout gracefully: flag `PAYMENT_PENDING_VERIFICATION` without double charging.
55. `TC-12V2-55`: Finalize canonical PMS checkout, revoke digital keys, and issue final tax invoice digital receipt.

### Domain 12: Guest Privacy Vault, GDPR & Command Center (Scenarios 56–60)
56. `TC-12V2-56`: Guest updates granular marketing and analytics consent preferences in Privacy Center.
57. `TC-12V2-57`: Reject GDPR erasure request for currently `IN_HOUSE` guest with pending folio balance.
58. `TC-12V2-58`: Execute GDPR erasure for past checked-out guest: pseudonymize PII while retaining fiscal invoice records.
59. `TC-12V2-59`: Log all consent modifications and privacy access requests to immutable compliance audit trail.
60. `TC-12V2-60`: Enterprise Guest Experience Command Center renders live arrival readiness, active journeys, and recovery alerts.
