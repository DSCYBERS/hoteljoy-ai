# DSCYBER AI Hotel OS — Route & Admin Interlink Matrix

Total route modules discovered in `src/routes/`: **115** files.  
All **31** sidebar navigation targets defined in `src/components/app-shell.tsx` (`NAV` array, lines 56–135) were checked programmatically against `src/routeTree.gen.ts` — **0 missing/broken navigation routes (`MISSING_ROUTE = 0`)**.

---

## 1. Public & Guest-Facing Routes

| Route Path | File | Purpose & Backend Dependency | Auth / Isolation |
|---|---|---|---|
| `/` | `src/routes/index.tsx` | Public AI Hotel OS landing showcase | Public (`no auth`) |
| `/about`, `/features`, `/features/$slug` | `about.tsx`, `features.index.tsx`, `features.$slug.tsx` | Product pillars & feature pages | Public (`no auth`) |
| `/sandbox` | `sandbox.tsx` | Isolated interactive guest/admin sandbox | Public isolated demo |
| `/book` | `book.tsx` | Direct hotel booking engine (`searchAvailability`, `createDirectBooking` in `src/lib/booking.functions.ts`) | Public (`SUPABASE_PUBLISHABLE_KEY`) |
| `/r/$qrToken`, `/guest`, `/guest/v2` | `r.$qrToken.tsx`, `guest.tsx`, `guest.v2.tsx` | Smart Room QR concierge portal (`/api/room-qr/$action`) | HMAC guest cookie + stay verification + 5-try lockout |
| `/auth`, `/reset-password`, `/staff` | `auth.tsx`, `reset-password.tsx`, `staff.tsx` | Direct Login / password recovery | Public auth (`Turnstile` + DB rate limit) |

---

## 2. Core Authenticated Navigation Routes (31 Verified `NAV` Links)

| Nav Group / Route | File | Min Role (`app-shell.tsx`) | Primary Data Module |
|---|---|---|---|
| `/dashboard` | `_authenticated/dashboard.tsx` | `maintenance` | Dashboard metrics |
| `/ai-manager` | `_authenticated/ai-manager.tsx` | `receptionist` | `/api/chat` + `ai.functions.ts` |
| `/reservations` | `_authenticated/reservations.tsx` | `receptionist` | `hotel.functions.ts` / `booking.functions.ts` |
| `/rooms` | `_authenticated/rooms.tsx` | `housekeeping` | `hotel.functions.ts` / `room-qr/` |
| `/fnb/menu` | `_authenticated/fnb.menu.tsx` | `restaurant_staff` | `room-qr/` KDS & POS menu |
| `/concierge/inbox` | `_authenticated/concierge.inbox.tsx` | `receptionist` | `room-qr/guest-portal.server.ts` |
| `/guests` | `_authenticated/guests.index.tsx` | `receptionist` | `hotel.functions.ts` |
| `/billing/invoices` | `_authenticated/billing.invoices.tsx` | `receptionist` | `billing` / `payment.functions.ts` |
| `/corporate/companies` | `_authenticated/corporate.companies.tsx` | `receptionist` | Corporate accounts + `$id` detail fixed null guard |
| `/operations/command` | `_authenticated/operations.command.tsx` | `receptionist` | Service requests & operational tasks |
| `/revenue/command` | `_authenticated/revenue.command.tsx` | `general_manager` (`revenue`) | Revenue management |
| `/market` | `_authenticated/market.tsx` | `receptionist` | `market.functions.ts` (fixed error boundary + `safe()`) |
| `/crm/segments`, `/crm/campaigns`, `/crm/loyalty`, `/crm/communications` | `_authenticated/crm/*.tsx` | `receptionist` (`guestExperience`) | Marketing & CRM phase 2 |
| `/housekeeping`, `/maintenance`, `/assets` | `_authenticated/{housekeeping,maintenance,assets}.tsx` | `housekeeping` / `maintenance` | Operations modules |
| `/ota` | `_authenticated/ota.index.tsx` | `general_manager` (`distribution`) | OTA channel manager (`ota/*.server.ts`) |
| `/corporate/kpis`, `/reports` | `_authenticated/{corporate.kpis,reports}.tsx` | `accountant` (`analytics`) | `reports.functions.ts` (`dashboard.corporate.tsx` fixed) |
| `/staff`, `/staff/roles`, `/audit-logs` | `_authenticated/{staff.index,staff.roles,audit-logs}.tsx` | `general_manager` / `super_admin` | Staff RBAC & audit trail |
| `/setup`, `/saas/white-label`, `/saas/tenants` | `setup.tsx` / `_authenticated/saas.{white-label,tenants}.tsx` | `hotel_owner` / `super_admin` | `saas-setup.server.ts` & tenant control plane |
| `/settings/gst`, `/settings/concierge`, `/settings` | `_authenticated/settings*.tsx` | `hotel_owner` / `general_manager` / `maintenance` | GST, Room QR/Wi-Fi, personal AI & backups (`settings.tsx` fixed) |

---

## 3. API & Webhook Routes (`src/routes/api/`)

| Endpoint | File | Verification Control | Status |
|---|---|---|---|
| `POST /api/payments/webhook` | `src/routes/api/payments.webhook.tsx` | Fail-closed HMAC verification (`RazorpayGateway` / `StripeGateway`) via `handlePaymentWebhook` | **HARDENED** |
| `POST /api/chat` | `src/routes/api/chat.ts` | Verified Supabase JWT (`getClaims`) or Better Auth session via `resolveVerifiedChatCaller` | **HARDENED** |
| `GET /api/cron/weekly-backup` | `src/routes/api/cron/weekly-backup.ts` | `Bearer CRON_SECRET` SHA-256 `timingSafeEqual`; fail-closed in production | **HARDENED** |
| `POST /api/public/hooks/ota-booking` | `src/routes/api/public/hooks/ota-booking.ts` | HMAC-SHA256 `timingSafeEqual` + timestamp skew guard | **VERIFIED** |
| `POST /api/public/hooks/ota-sync` | `src/routes/api/public/hooks/ota-sync.ts` | `x-ota-cron-secret` SHA-256 `timingSafeEqual` | **VERIFIED** |
| `GET/POST /api/room-qr/$action` | `src/routes/api/room-qr.$action.ts` | Preview public-only; `order`/`request`/`chat`/`checkout` require verified stay cookie | **VERIFIED** |
| `ALL /api/auth/$` | `src/routes/api/auth/$.ts` | Better Auth handler | **VERIFIED** |
