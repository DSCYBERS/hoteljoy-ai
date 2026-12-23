# Phase 12: Digital Pre-Arrival & Contactless Arrival Workflow

### 12-Step Contactless Arrival Pipeline
1. **Booking Eligibility Check:** Confirm reservation status is active and not cancelled.
2. **Authenticated Guest Association:** Verify that the claiming guest owns an active `GuestStayAccessGrant`.
3. **Pre-Arrival Registration:** Collect required guest registration details (estimated arrival time, vehicle registration, special dietary requirements).
4. **Identity Evidence Submission:** Collect passport / government ID image and data fields.
5. **Staff Review & Approval:** Front Desk agent or authorized compliance service approves or rejects identity evidence.
6. **Payment & Guarantee Verification:** Validate deposit status, credit card pre-authorization, or direct bill billing agreement.
7. **Physical Room Assignment:** Verify physical room has been assigned in canonical PMS.
8. **Housekeeping Readiness Inspection:** Room status must be verified as `INSPECTED` / `CLEAN`.
9. **Maintenance Restriction Check:** Ensure room has zero active `OUT_OF_ORDER` or high-priority maintenance blocks.
10. **Canonical PMS Check-In Execution:** Call existing PMS `checkInReservation` domain service to transition stay status to `CHECKED_IN`.
11. **Digital Key Provisioning:** Trigger approved lock-vendor credential generation for the assigned room and valid stay dates.
12. **Arrival Instructions Dispatch:** Deliver in-app room directions, Wi-Fi credentials, and welcome guide.
