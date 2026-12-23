# Phase 12: 55-Scenario Acceptance Test Matrix

| Scenario # | Domain Area | Scenario Name & Test Focus |
|---|---|---|
| 01 | Guest Identity | Guest registration and sign-in |
| 02 | Guest Identity | Passkey / tokenized authentication |
| 03 | Guest Identity | Account recovery and session revocation |
| 04 | Reservation Claiming | Reservation claiming authorization with invitation token |
| 05 | Reservation Claiming | Reservation lookup brute-force protection (rate limit lockout) |
| 06 | Reservation Claiming | Rejection of expired invitation tokens |
| 07 | Reservation Claiming | Rejection of replayed / already-redeemed invitation tokens |
| 08 | Reservation Claiming | Scoped permissions: Primary booker vs accompanying guest |
| 09 | Tenant Isolation | Cross-property access rejection |
| 10 | Digital Identity | Identity document upload validation (file type and size) |
| 11 | Digital Identity | Identity evidence encryption and restricted access |
| 12 | Digital Identity | Staff identity review workflow (approval vs rejection) |
| 13 | Check-In Eligibility | Deterministic eligibility evaluation |
| 14 | Check-In Eligibility | Missing identity verification blocks digital check-in |
| 15 | Check-In Eligibility | Unready room (dirty / uninspected) blocks check-in |
| 16 | Check-In Eligibility | Maintenance-blocked room (out-of-order) blocks check-in |
| 17 | Check-In Orchestration | Duplicate check-in request idempotency |
| 18 | Check-In Orchestration | Canonical PMS check-in execution and stay state update |
| 19 | Digital Key | Unsupported digital lock provider returns truthful UNAVAILABLE state |
| 20 | Digital Key | Unauthorized key issuance rejection |
| 21 | Digital Key | Room reassignment triggers old key revocation |
| 22 | Digital Key | Stay checkout triggers immediate key revocation |
| 23 | Service Catalog | Service catalog price and tax validation |
| 24 | Service Catalog | Sold-out / outside-operating-hours service handling |
| 25 | Room Service | Room service order acceptance by POS |
| 26 | Room Service | Duplicate order submission rejection |
| 27 | Room Service | KDS readiness verified from actual kitchen event |
| 28 | Room Service | Room service folio charge idempotency |
| 29 | Service Operations | Guest service request SLA escalation |
| 30 | Omnichannel Messaging | Internal staff notes segregated from guest messages |
| 31 | AI Concierge | AI concierge grounded in verified property policies |
| 32 | AI Concierge | AI prompt-injection resistance |
| 33 | AI Concierge | AI cross-guest data denial |
| 34 | AI Concierge | AI financial action prohibition (refuses refunds / rate edits) |
| 35 | Notifications | Guest notification consent enforcement |
| 36 | Messaging Webhooks | Messaging webhook HMAC signature validation |
| 37 | Messaging Webhooks | Provider delivery failure and retry recovery |
| 38 | Folio & Billing | Folio balance accuracy matching canonical ledger |
| 39 | Secure Payments | Verified payment callback processing |
| 40 | Secure Payments | Payment timeout handling |
| 41 | Secure Payments | Concurrent payment idempotency |
| 42 | Express Checkout | Express checkout eligibility check (zero balance / clean folio) |
| 43 | Express Checkout | Folio changes during checkout trigger re-validation |
| 44 | Express Checkout | Duplicate checkout prevention |
| 45 | Loyalty Experience | Loyalty points viewing and single-redemption consistency |
| 46 | Guest Privacy | Guest preference and marketing consent withdrawal |
| 47 | Feedback & Reputation | Authentic guest feedback submission |
| 48 | Service Recovery | Service recovery compensation requires human staff approval |
| 49 | Data Retention | Guest identity retention policy purging |
| 50 | UX & Mobile | Accessible mobile PWA navigation |
| 51 | Multi-Tenant Safety | Multi-tenant brand isolation |
| 52 | Reliability | Worker recovery without state corruption |
| 53 | Reliability | PMS operations continue normally during AI provider outage |
| 54 | Reliability | Payment outage does not corrupt finance records |
| 55 | End-to-End Pilot | Full arrival-to-checkout journey |
