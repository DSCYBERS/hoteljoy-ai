# HotelJoy AI — Architecture & Implementation Plan

## 1. Re-scoping

The existing repository ("AI Hotel OS") is a property-management system with CRM, OTA channel connectors, revenue engine, housekeeping/maintenance, F&B, events, and spa. It is **single-property, global-scope** (all data shared, no property-scoped authorization), and has no customer-facing OTA booking funnel with payments, no closed-loop AI, and no admin console.

**HotelJoy AI** re-scopes this into an India-first OTA marketplace + autonomous hotel OS with four connected interfaces:

- Customer OTA (discovery → booking → payment → support)
- Hotel Partner OS (property ops)
- AI Hotel General Manager (central coordinator + specialized agents)
- Platform Admin Console (verification, commissions, reconciliation, audit)

## 2. Architecture principles (per requirements)

- Modular monolith, TanStack Start + React + Tailwind, Supabase PostgreSQL.
- Same authoritative booking/inventory/financial records across all four interfaces.
- Closed-loop AI lifecycle: OBSERVE → ANALYZE → PLAN → AUTHORIZE → EXECUTE → VERIFY → LEARN.
- Integer paise for money, explicit currency codes, UTC timestamps + property-local time handling.
- Transactional inventory reservation, idempotency, unique gateway references, immutable financial event history.
- Never treat cached search availability as proof a room is bookable.
- No fabricated integrations, data, or compliance claims. Label mocked integrations clearly.

## 3. Module organization

| Module           | Responsibility                                                  |
| ---------------- | --------------------------------------------------------------- |
| identity         | Users, profiles, roles, permissions, memberships                |
| organizations    | Hotel companies/owners, verification status                     |
| properties       | Hotel properties, documents, local timezone/currency            |
| rooms            | Room types, physical rooms, amenities, images                   |
| inventory        | Daily inventory, holds, overrides, availability calculus        |
| rates            | Rate plans, daily rates, price rules, min/max enforcement       |
| bookings         | Booking state machine, items, cancellation policies             |
| payments         | Payment orders, events, refunds, gateway webhooks (paise)       |
| commissions      | Commission entries, settlements                                 |
| payouts          | Hotel payouts, reconciliation                                   |
| guests           | Guest profiles, preferences, communications                     |
| housekeeping     | Tasks, checklists, room readiness                               |
| maintenance      | Tickets, work orders, vendors                                   |
| ai-orchestration | Central coordinator, runs, recommendations, approvals, outcomes |
| integrations     | Channel connections, external ID mappings, sync jobs, errors    |
| reporting        | Revenue, occupancy, reconciliation reports                      |

## 4. Data model additions (new migrations)

New tables:

- `organizations` — hotel company/owner entity (legal name, GSTIN, PAN, verification status)
- `property_members` — user ↔ property membership with role
- `properties` — hotel property (name, address, city, country, currency, timezone, status, verification)
- `property_documents` — uploaded verification documents (private storage)
- `inventory_holds` — temporary holds with expiry, idempotency key
- `payment_orders` — gateway payment order (paise, currency, gateway reference, idempotency key)
- `payment_events` — immutable webhook/event history (idempotency key)
- `refunds` — refund records (paise, gateway reference, status state machine)
- `commission_entries` — per-booking commission (paise)
- `payouts` — hotel payouts (paise, status, reconciliation ref)
- `ai_runs` — AI run lifecycle record (observe-analyze-plan-authorize-execute-verify-learn)
- `ai_evidence` — evidence references for an AI run
- `ai_recommendations` — proposed actions with expected outcome, uncertainty
- `ai_approvals` — approval status for consequential actions
- `ai_outcomes` — actual outcome vs expected, verification evidence
- `audit_logs` — extended (already exists, keep)
- `notifications` — already exists, keep

Existing tables to reuse/extend: `users` (auth.users), `profiles`, `user_roles`, `room_types`, `rooms`, `reservations`, `guests`, `ota_connections`, `ota_reservations`, `ota_sync_jobs`, `ota_sync_events`, `audit_logs`, `notifications`, `housekeeping_tasks`, `maintenance_tickets`.

## 5. Authorization model

- Role-based + property-scoped. Every data row is scoped to a `property_id`.
- RLS policies: users can only see records for properties they are members of.
- Super Admin / Platform Admin can see all properties.
- AI tools require explicit `property_id` scope and action permission (e.g. `pricing.publish`, `payment.refund`, `commission.adjust`).
- Human approval required for: pricing publication, financial actions (refunds, payouts, commissions), consequential AI actions.

## 6. Vertical slice 1 (Phase 1 deliverable)

**Verified hotel listings → availability → inventory hold → payment verification → booking confirmation → hotel dashboard**

1. Customer OTA: `/` landing with destination/date search, property listings
2. Property page: room types, availability, price breakdown
3. Availability API: `public_availability` RPC + recheck at hold time (never trust cached search)
4. Inventory hold: `inventory_holds` with TTL, idempotency key, transactional
5. Payment order: `payment_orders` (paise), gateway integration (test mode sandbox)
6. Payment verification: webhook signature validation, idempotent events
7. Booking confirmation: state machine `pending → confirmed`, only after verified payment
8. Hotel dashboard: occupancy, today's reservations, revenue

## 7. Acceptance criteria (tests)

- Unauthorized users cannot access another hotel's records.
- Concurrent booking attempts cannot oversell protected inventory (advisory locks / serializable).
- Duplicate payment webhooks cannot double-confirm or double-account.
- Failed/delayed payments produce recoverable states.
- Refund status reflects verified provider outcomes.
- AI recommendations cite actual evidence.
- AI actions respect permissions and approval requirements.
- Failed integration jobs visible and safely recoverable.
- Revenue/occupancy calculations reproducible.

## 8. Deliverables

- Architecture & implementation plan (this doc)
- Versioned DB migrations
- Working frontend + backend modules
- Auth + authorization
- Booking/payment integration (sandbox)
- AI orchestration + tool permissions
- Hotel Partner OS + admin console
- Automated tests + reproducible instructions
- `.env.example` (no real secrets)
- Deployment + backup instructions
- API docs + runbooks
- Capability report (implemented/tested/incomplete/proposed)
