# DSCYBER AI Hotel OS — Security Audit Report

**Audit Standard:** OWASP ASVS / OWASP Top 10 / Multi-Tenant SaaS Isolation  
**Date:** 2026-12-13  

---

## 1. Critical & High Vulnerabilities Found and Remediated

1. **P0 — Payment Webhook Signature Bypass (`src/routes/api/payments.webhook.tsx`, `src/lib/payment.webhook.server.ts`)**
   - **Finding:** When no real gateway verified the request, execution fell back to `SandboxGateway.verifyWebhookSignature`, which unconditionally returned `signatureValid: true`. Attackers could spoof `payment.captured` webhooks without any secret.
   - **Remediation:** Enforced fail-closed `401` responses in `handlePaymentWebhook`; disabled sandbox fallback in `production`; required explicit `PAYMENT_SANDBOX_WEBHOOK_ENABLED=true` (+ optional HMAC secret) outside production; switched client creation to `supabaseAdmin`. Verified with 5 tests in `tests/payment-webhook-security.test.ts`.
2. **P0 — JWT Signature Bypass in AI Chat API (`src/routes/api/chat.ts`, `src/lib/chat-auth.server.ts`)**
   - **Finding:** Parsed Bearer and `sb_access_token` JWTs using `Buffer.from(token.split(".")[1], "base64")` without cryptographic signature verification, trusting attacker-supplied `sub` and `role` claims.
   - **Remediation:** Replaced unverified base64 decoding with cryptographic Supabase `auth.getClaims(jwt)` / Better Auth `auth.api.getSession` via `resolveVerifiedChatCaller`. Verified with 4 tests in `tests/auth-security-regression.test.ts`.
3. **P0 — Unauthenticated Demo Cookie Service-Role DB Bypass (`src/integrations/supabase/auth-middleware.ts:166-170`)**
   - **Finding:** Requests carrying `Cookie: hotel_demo_mode=1` on `GET` ServerFns received a Supabase client initialized with `SUPABASE_SERVICE_ROLE_KEY`, bypassing PostgreSQL RLS completely.
   - **Remediation:** Rejected `isDemoMode` inside `requireSupabaseAuth` (error `"Unauthorized: Demo mode cannot access private tenant data"`), and lowered client demo role label in `src/lib/unified-auth.tsx` from `super_admin` to `receptionist`.
4. **P1 — Spoofable Cron Header on Weekly Backup Endpoint (`src/routes/api/cron/weekly-backup.ts`)**
   - **Finding:** `x-vercel-cron: 1` header bypassed authorization if `CRON_SECRET` was missing.
   - **Remediation:** Enforced SHA-256 `timingSafeEqual` on `Authorization: Bearer <CRON_SECRET>` and failed closed whenever `NODE_ENV === "production"` without `CRON_SECRET`.
5. **P1 — Stale CSP Origin (`Caddyfile:13`) & Client Role Fallbacks (`app-shell.tsx`, `_authenticated/route.tsx`)**
   - **Remediation:** Updated CSP `connect-src` to `https://ahrrfqjoinzyredrxtps.supabase.co` and `wss://ahrrfqjoinzyredrxtps.supabase.co`; changed default UI fallback role from `super_admin` to `maintenance`; restricted admin onboarding skip to `admin@dscyber.in` exact match.

---

## 2. Controls Verified Operational (Already Solid)

- **OTA Webhook (`src/routes/api/public/hooks/ota-booking.ts`)**: Enforces HMAC-SHA256 via `crypto.timingSafeEqual` and timestamp replay tolerance.
- **OTA Cron Drain (`src/routes/api/public/hooks/ota-sync.ts`)**: Enforces `x-ota-cron-secret` comparison using SHA-256 `timingSafeEqual`.
- **Smart Room QR Guest Portal (`src/lib/room-qr/guest-portal.server.ts`, `src/routes/api/room-qr.$action.ts`)**:
  - Public preview (`GET /api/room-qr/preview`) never returns Wi-Fi credentials, guest PII, invoices, or conversation transcripts.
  - Stay verification binds to active `checked_in` reservation in the scanned room, hashes IP addresses, enforces a 5-failure / 15-minute lockout (`qr_verify_rate_limits`), and invalidates sessions in `guest_access_sessions` upon check-out/cancel/no-show (`src/lib/hotel.functions.ts:151-160`).

---

## 3. Residual Security Risks & Completed Hardening

| Severity | Finding | Location | Status & Notes |
|---|---|---|---|
| **Closed (Was High)** | **424 Admin ServerFns Across 27 Modules Omitted `requireSupabaseAuth`** (`agent-studio`, `assurance*`, `commercial`, `demand`, `development`, `ecosystem`, `edge-fleet*`, `executive-intelligence`, `finance*`, `fleet*`, `guest-experience*`, `intelligence*`, `investment`, `launch*`, `marketplace*`, `network`, `saas-commerce`, `saas-setup`, `workforce`). | `src/lib/*.functions.ts` | **FIXED** — Added `.middleware([requireSupabaseAuth])` across all `424` administrative ServerFns; only the 5 intentionally public endpoints (`verifyAuthChallenge`, `checkDirectLoginRateLimit`, `getSignupStatus`, `searchAvailability`, `createDirectBooking`) remain public. Note: underlying Phase 4–22 domain engines still use in-memory singletons pending PostgreSQL backing. |
| **Closed (Was P1)** | **Staff RBAC Lookup Bug (`assertStaffRole`)** across Room QR, F&B Menu/KDS, Concierge Config, and White Label modules (`context.roles` / `authSession.user.role` were unset). | `src/lib/staff-role-auth.server.ts`, `room-qr.functions.ts`, `fnb-menu.functions.ts`, `concierge-config.functions.ts`, `white-label.functions.ts`, `guest-inbox.functions.ts` | **FIXED** — Created `resolveVerifiedRoles` & `assertStaffRole` querying `public.user_roles` alongside verified JWT claims. |
| **Migration Ready (Open Live DDL)** | **30 Legacy `USING (true)` Permissive RLS Policies** across 6 earlier SQL migrations (`20260701161053*`, `20260705030354*`, `20260707054806*`, `20261018000000*`, `20261118120000*`, `20261118380000*`). | `supabase/migrations/20261214000000_role_permissions_and_rls_hardening.sql` | Migration created to tighten assurance/launch `USING (true)` policies and seed `accountant`/`restaurant_staff`/`maintenance` baseline `role_permissions`; `role_permissions` seeded live via REST (`4`/`3`/`1` rows), while SQL DDL awaits `SUPABASE_ACCESS_TOKEN` or Supabase SQL Editor execution. |
| **Medium (Open)** | **Better Auth Session Bridge Uses Service Role Key (`auth-middleware.ts:140-144`)**: When Better Auth cookie is used instead of a Supabase JWT, `context.supabase` uses `SUPABASE_SECRET_KEY`, relying on application-level filters instead of Supabase Postgres RLS. | `src/integrations/supabase/auth-middleware.ts:138-159` | Scope Better Auth DB queries with explicit `property_id`/`owner_user_id` filters or mint short-lived scoped Supabase JWTs. |
