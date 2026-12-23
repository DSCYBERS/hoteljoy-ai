# Phase 12: Deterministic Digital Check-In Eligibility Engine

### Eligibility State Machine
The Check-in Eligibility Engine evaluates live operational parameters and outputs one of the following deterministic states:

- `NOT_ELIGIBLE`: Stay date is in the future (>24h before standard check-in time) or reservation is cancelled/no-show.
- `AWAITING_GUEST_INFORMATION`: Mandatory pre-arrival registration fields are incomplete.
- `AWAITING_ID_VERIFICATION`: Government ID has not been uploaded or is pending front-desk review.
- `AWAITING_PAYMENT`: Deposit or credit card pre-authorization is missing or declined.
- `AWAITING_ROOM`: Physical room is unassigned, currently dirty, or under active maintenance.
- `AWAITING_STAFF_APPROVAL`: Property policy requires in-person regulatory/police registration card signing.
- `ELIGIBLE`: All regulatory, payment, and operational conditions met; guest may click "Complete Check-In".
- `CHECKED_IN`: Canonical PMS check-in has successfully completed.
- `BLOCKED`: Guest is flagged on property security list or credit blacklist.

### Non-Negotiable Invariant
Completing a web form NEVER marks a guest as `CHECKED_IN`. Only an authoritative transition in the canonical PMS advances the stay status.
