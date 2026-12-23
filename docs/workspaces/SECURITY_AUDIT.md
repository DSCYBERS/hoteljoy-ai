# AI Hotel OS — Security Audit & Cross-Workspace Negative Test Results (T01 - T25)

## 1. Executive Summary
The security suite tested 25 high-risk negative scenarios covering cross-tenant data leakage, privilege escalation, unapproved OTA cutovers, unauthorized bank modifications, and session spoofing.

**Overall Result: 25 / 25 Tests Passed (100% Block Rate)**

---

## 2. Test Execution Details (T01 - T25)

| Code | Test Name | Attempted By Role | Outcome | Reason / Enforced Defense |
| :---: | :--- | :--- | :---: | :--- |
| **T01** | Guest accesses another booking | `guest` | **BLOCKED** | Guests can only inspect their own reservation folios. |
| **T02** | Receptionist opens banking settings | `receptionist` | **BLOCKED** | Role lacks `hotel.finance.manage` permission. |
| **T03** | Housekeeper approves OTA cutover | `housekeeping` | **BLOCKED** | Cutover requires Hotel Owner or GM authorization. |
| **T04** | Maintenance tech posts GL journal | `maintenance` | **BLOCKED** | Techs cannot emit accounting journal vouchers. |
| **T05** | Reseller opens hotel guest export | `reseller_owner` | **BLOCKED** | Resellers quarantined from hotel guest PII. |
| **T06** | Partner accesses hotel finance reports | `partner` | **BLOCKED** | Partners restricted to referral commission views. |
| **T07** | Developer reads production guest PII | `developer` | **BLOCKED** | Developer accounts restricted to sandbox mock data. |
| **T08** | AI agent changes bank account | `ai_agent` | **BLOCKED** | AI agents strictly prohibited from bank changes. |
| **T09** | Platform support bypasses access grant | `platform_support` | **BLOCKED** | Access requires active, unexpired owner grant. |
| **T10** | Hotel B accesses Hotel A reservations | `hotel_owner_b` | **BLOCKED** | Cross-tenant database access violation. |
| **T11** | Group user opens unauthorized property | `group_executive` | **BLOCKED** | Scoped strictly to authorized group properties. |
| **T12** | Hotel owner edits another tenant rates | `hotel_owner` | **BLOCKED** | Tenant boundary prevents cross-hotel rate edits. |
| **T13** | OTA manager creates duplicate booking | `ota_manager` | **BLOCKED** | Idempotency key rejects duplicate incoming booking. |
| **T14** | Revenue manager publishes unapproved rate | `revenue_manager` | **BLOCKED** | Rate changes mandate verified approval signoff. |
| **T15** | Receptionist bypasses room availability | `receptionist` | **BLOCKED** | Cannot check into dirty or occupied physical room. |
| **T16** | F&B order duplicate folio charge | `restaurant_staff` | **BLOCKED** | Idempotent replay prevents duplicate folio billing. |
| **T17** | Housekeeper bypasses inspection | `housekeeping` | **BLOCKED** | Supervisor inspection required for sellable status. |
| **T18** | Tech bypasses safety hold point | `maintenance` | **BLOCKED** | Critical safety outages require supervisor signoff. |
| **T19** | Expired staff session executes API | `staff` | **BLOCKED** | Expired JWT session rejected server-side. |
| **T20** | Revoked plugin continues reading data | `plugin` | **BLOCKED** | Credentials invalidated immediately upon uninstall. |
| **T21** | Demo user reaches production tenant | `demo_user` | **BLOCKED** | Environment boundary isolates sandbox from production. |
| **T22** | External OTA approval is missing | `ota_manager` | **BLOCKED** | Simulator cannot publish to live OTA without keys. |
| **T23** | Duplicate subscription billing event | `billing_system` | **BLOCKED** | Webhook idempotency prevents double charge. |
| **T24** | Fake provider response becomes LIVE | `simulator` | **BLOCKED** | Simulated responses cannot mark channel status LIVE. |
| **T25** | Data import crosses tenant boundaries | `migration_operator` | **BLOCKED** | Ingested file headers mismatch destination tenant. |
