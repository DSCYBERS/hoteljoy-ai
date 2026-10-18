# OTA & Channel Partner Platform

A new **OTA Partner Center** module inside AI Hotel OS: marketplace, guided connection wizard, unified inventory & rates, reservation sync, AI OTA Manager, analytics, notifications.

## Reality check on live OTA APIs

Booking.com, Expedia, Agoda, MakeMyTrip, Goibibo, Trip.com and Airbnb all require a signed partnership + certification before they issue API credentials. So this module ships as a **production-ready connector framework**:

- Every provider is a plugin with a declared capability manifest (auth method, supported push/pull operations, rate limits, approval status).
- Two connector drivers ship working end-to-end: **Manual/CSV-JSON import** and a **Sandbox simulator** (generates bookings, modifications, cancellations, and fails realistically) so every screen, worker, retry path and analytic is real and testable today.
- Adding a certified provider later = drop in one connector file + credentials, no core changes.

## Milestone 1 — Foundation + Partner Center

Database: `ota_providers` (catalog/capabilities), `ota_connections` (per-hotel account, encrypted credentials, health, sync state), `ota_room_mappings`, `ota_rate_plan_mappings`, `ota_sync_jobs`, `ota_sync_events` (full history), `ota_reservations` (external booking ledger linked to `reservations`).

- Credentials encrypted at rest (AES-256-GCM, server-only key); never returned to the browser.
- RLS: read for manager+; write/connect for owner/super-admin. Every action written to `audit_logs`.
- Pages: `/ota` (Control Center: connection cards, health, pause/resume, test, retry), `/ota/marketplace` (search, categories, feature matrix, integration guides).
- Guided connection wizard: provider → auth → validate → property → room mapping → rate mapping → tax → sync settings → test sync → activate. Providers needing certification show the approval checklist instead of a fake connect.

## Milestone 2 — Sync engine, inventory & rates

- Connector framework `src/lib/ota/connectors/*` with a common interface: `validate`, `fetchProperties`, `pullReservations`, `pushInventory`, `pushRates`.
- Background worker via a public cron route (`/api/public/hooks/ota-sync`) + pg_cron: pulls reservations, pushes queued inventory/rate changes, exponential-backoff retries, per-provider rate limiting, dead-letter on repeated failure.
- Inbound bookings create/update guest, reservation, invoice draft and housekeeping task — reusing existing modules, idempotent on external booking ID.
- `/ota/inventory`: calendar grid of availability, blocks, stop-sell per channel with preview-then-publish.
- `/ota/rates`: base/seasonal/weekend/holiday/event/corporate/promo/last-minute rules, min/max stay, advance-booking rules, diff preview before publish.

## Milestone 3 — AI, analytics, notifications

- `/ota/analytics`: revenue by channel, commission analysis, ADR, RevPAR, occupancy, cancellations, booking pace, direct vs OTA — with CSV/Excel/PDF export (reuses existing export + export-audit helpers).
- AI OTA Manager (Lovable AI, `openai/gpt-5.6-sol`): reads sync events, mappings and performance, explains API errors in plain language, flags overbooking risk, mapping gaps and pricing opportunities. Surfaces in the existing AI chat plus an insights panel on `/ota`.
- Notification preferences table + triggers for new/modified/cancelled bookings, failed syncs, outages, credential expiry, pricing and inventory conflicts — delivered through the existing notification bell.
- Sample data (2 connected sandbox channels with mapped rooms, bookings, and a failed job) + test cases and module docs.

## Technical notes

- TanStack `createServerFn` for all app logic; only the cron webhook is a public route.
- Secrets stay server-side; per-connection credentials encrypted with a Lovable-provisioned key.
- Plugin registry is data-driven so hotel chains can hold many connections per provider.
