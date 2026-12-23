# DSCYBER AI Hotel OS — System Architecture & Capability Audit

**Audit Mode:** `FULL-SYSTEM + AUTO-FIX`  
**Audit Date:** 2026-12-13  
**Scope:** Full repository discovery, frontend routes (`src/routes/`), server functions (`src/lib/*.functions.ts`), API handlers (`src/routes/api/`), authentication & RBAC, Smart Room QR portal, PostgreSQL/Supabase/Neon migrations, AI agent modules, and build/test pipelines.  
**Constraint Compliance:** No production deployment executed; no production database rows modified or deleted; `src/routeTree.gen.ts` left auto-generated without manual edits.

---

## 1. Repository Footprint (Observed Census)

| Layer | Directory / Scope | Count | Evidence |
|---|---|---:|---|
| Routes | `src/routes/**/*.{ts,tsx}` | 115 | TanStack Start file-based routes (`src/routeTree.gen.ts`) |
| Sidebar Admin Nav | `src/components/app-shell.tsx` (`NAV`) | 31 | All 31 paths verified present in `src/routeTree.gen.ts` |
| Server Functions | `src/lib/*.functions.ts` | 59 | TanStack Start `createServerFn` modules |
| Domain Modules | `src/lib/*/` | 36 | Core PMS, CRS/OTA, Room QR, Serverless, Phase 4–22 SaaS engines |
| AI Agent Runtime | `src/lib/agents/` | 13 | Agent registry, tool gateway, workflow compiler, approval engine, housekeeping assistant |
| SQL Migrations | `supabase/migrations/*.sql` | 65 | 152 `ENABLE ROW LEVEL SECURITY` statements; 30 legacy `USING (true)` policies |
| Automated Test Suites | `tests/*.test.*` | 54 | Vitest v5.1.2 unit/integration/security regression suites |

---

## 2. Capability Classification Matrix

| Capability / Module | Status | Backing Persistence & Controls | Key Files / Notes |
|---|---|---|---|
| **Authentication & Session Engine** | Fixed / Production-Ready (with Neon + Supabase env) | Better Auth (`src/lib/better-auth.ts`) + Supabase JWT `getClaims` (`src/integrations/supabase/auth-middleware.ts`), direct login rate limiting (`src/lib/auth-security.functions.ts`). | Closed P0 unauthenticated `hotel_demo_mode=1` service-role DB bypass in `auth-middleware.ts` and removed `.includes("admin")` check in `src/routes/_authenticated/route.tsx`. |
| **AI Chat Endpoint (`/api/chat`)** | Fixed / Cryptographically Verified | Calls `resolveVerifiedChatCaller` (`src/lib/chat-auth.server.ts`) + `supabaseAdmin` (`src/integrations/supabase/client.server.ts`). | Closed P0 unverified base64 JWT decode bypass; now verifies Supabase JWTs via `getClaims` or Better Auth sessions. |
| **Payment Webhooks (`/api/payments/webhook`)** | Fixed / Fail-Closed | `handlePaymentWebhook` (`src/lib/payment.webhook.server.ts`) + `RazorpayGateway` / `StripeGateway` (`src/lib/payment.gateway.server.ts`). | Closed P0 `SandboxGateway` fallback bypass in production; fixed Stripe timestamp seconds/ms conversion & `metadata.payment_order_id` extraction; added `SUPABASE_SECRET_KEY` support. |
| **Weekly Serverless Backups (`/api/cron/weekly-backup`)** | Fixed / Fail-Closed | `isAuthorizedCronRequest` + `createEncryptedDatabaseBackup` / `verifySystemBackup` (`src/lib/serverless/weekly-backup.server.ts`). | Closed spoofable `x-vercel-cron: 1` unauthenticated trigger when `CRON_SECRET` is unset in production; uses constant-time SHA-256 `timingSafeEqual`. |
| **Core PMS, Reservations, Guests, Folios & Corporate Billing** | Operational | Supabase Postgres (`reservations`, `guests`, `rooms`, `room_types`, `invoices`, `companies`) + `hotel.functions.ts`, `booking.functions.ts`. | Fixed TS payload typing in `hotel.functions.ts`; verified check-out revokes active `guest_access_sessions` in Neon. |
| **Smart Room QR Concierge (`/r/$qrToken`, `/api/room-qr/$action`)** | Operational | Neon Postgres (`room_qr_codes`, `guest_access_sessions`, `qr_verify_rate_limits`, `pos_menu_*`, `guest_service_requests`, `guest_conversations`) + Supabase `reservations`. | Public preview (`resolveQrPreview`) omits private Wi-Fi secrets, guest PII, and billing; verified stay session + 5-attempt IP/QR rate limit required for orders/requests/chat/checkout. |
| **Hotel Setup Center (`/setup`)** | Fixed / Operational | PostgreSQL `hotel_setup_drafts` + `hotel_domain_verifications` (`20261119120000_setup_center_runtime_repair.sql`). | Added `setupDraftsTable` typed bridge in `src/lib/saas-setup.server.ts` and Zod v4 two-arg `z.record` fix in `src/lib/saas-setup.functions.ts`; 8/8 `hotel-setup-center-p0.test.ts` pass against Postgres. |
| **OTA Channel Manager (`/ota/*`, `/api/public/hooks/ota-*`)** | Operational | `ota_connections`, `ota_providers`, `ota_booking_conflicts`, `ota_rate_parity_checks`; HMAC-SHA256 webhook verification + `timingSafeEqual` cron secret on `ota-sync.ts`. | Fixed expression lint issue in `ota.connect.tsx`. `8/8` `ota-onboarding-regression.test.ts` pass. |
| **Market Intelligence (`/market`)** | Fixed / Operational | Neon tables (`market_settings`, `market_events`, `market_event_scans`) + Supabase `room_types`, `revenue_settings`, `reservations`. | Fixed error-swallowing `safe()` query wrappers in `market.functions.ts` and `ErrorComponentProps` typing in `market.tsx`. |
| **Reverse Proxy Security Headers (`Caddyfile`)** | Fixed | `Caddyfile` security headers. | Replaced dead `lsaiumxlcanxqdlsijxb.supabase.co` CSP origin with active `ahrrfqjoinzyredrxtps.supabase.co`. |
| **Enterprise Phase 4–22 Control Planes & Dashboards** | Partially Functional (In-Memory Simulation) | 26 `.functions.ts` modules backed by in-memory singletons rather than PostgreSQL tables; ESLint reports 1,193 `no-explicit-any` & ~23.4k formatting warnings repo-wide. | Fixed TS compilation across all affected `.functions.ts` files (`z.record` two-arg Zod v4 API) and added `requireSupabaseAuth` middleware to mutating `finance-erp.functions.ts` POST handlers. Remaining in-memory endpoints lack PostgreSQL durability and auth middleware (see `SECURITY-AUDIT.md` and `RELEASE-READINESS.md`). |
| **Infrastructure Command (`/dashboard/infrastructure`)** | Partially Functional / UI Placeholder | `infrastructure.functions.ts` reads in-memory singletons; `slos` & `releaseHistory` return `[]` (`slos[0]?.currentAvailabilityPercent?.toFixed(3) \|\| "99.985"`). | Fixed `requireInfrastructureOperator` middleware chaining (`context.supabase`/`context.userId` typing) and serializable return types. |
