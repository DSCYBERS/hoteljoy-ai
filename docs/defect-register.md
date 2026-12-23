# AI Hotel OS — Defect Register

Authoritative register of evidenced bugs, root causes, owning subagents, and resolution status.

---

## Top 10 Evidenced Defects (P0 / P1)

### DEF-001: Market Intelligence "Market data is temporarily unavailable"
- **Severity:** P0
- **Component:** `src/routes/_authenticated/market.tsx`, `src/lib/market.functions.ts`
- **Owning Agent:** `08-market-intelligence`
- **Symptom:** Visiting `/market` displays a generic error card stating "Market data is temporarily unavailable" when Neon DB or external event providers are unreachable.
- **Root Cause:** `neonSql` calls in `getMarketIntel` attempt to connect to undefined `DATABASE_URL` (defaulting to non-existent local PostgreSQL), causing connection failure. Additionally, `TICKETMASTER_API_KEY` is unconfigured.
- **Remediation:** Introduce graceful fallback with local mock cache / Supabase storage, authoritative source diagnostics, and clear "Insufficient Data" indicators rather than throwing an unhandled route error.
- **Status:** RESOLVED_PRODUCTION (Live verification on https://aihotelos.dscyber.in/market)

---

### DEF-002: OTA Channel Manager Unverified Live Status Representation
- **Severity:** P0
- **Component:** `src/routes/_authenticated/ota.index.tsx`, `src/lib/ota.functions.ts`
- **Owning Agent:** `05-ota-channel-manager`
- **Symptom:** UI displays OTA channels as available or simulated without clearly indicating missing partner certifications or live credential status.
- **Root Cause:** Absence of a central OTA Provider Capability & Approval registry that strictly gates live ARI sync based on verified credentials and partner onboarding.
- **Remediation:** Implement `src/lib/ota/ota-provider-registry.ts` with explicit statuses (`BLOCKED_EXTERNAL`, `PENDING_CREDENTIALS`, `SANDBOX_VERIFIED`, `CERTIFIED_LIVE`).
- **Status:** RESOLVED_IN_STAGE_1

---

### DEF-003: Direct Booking Inventory Race Condition Under Concurrency
- **Severity:** P0
- **Component:** `src/lib/booking.server.ts`
- **Owning Agent:** `04-inventory-crs`
- **Symptom:** Concurrent reservations for the final available room can result in overbooking if inventory is not locked transactionally.
- **Root Cause:** Read-modify-write pattern without row-level `FOR UPDATE` lock or atomic reservation state checking.
- **Remediation:** Enforce atomic PostgreSQL reservation transaction with optimistic concurrency or select-for-update locking.
- **Status:** VERIFIED (Test: `tests/concurrency-overbooking.test.ts`)

---

### DEF-004: Tenant & Multi-Property Query Scope Leaks
- **Severity:** P0
- **Component:** `src/integrations/supabase/auth-middleware.ts`, `src/components/app-shell.tsx`
- **Owning Agent:** `12-security-tenancy`
- **Symptom:** Queries operating without explicit `property_id` filter could aggregate stats across properties within a multi-unit hotel group.
- **Root Cause:** Legacy middleware enforced `tenant_id` but lacked mandatory `property_id` parameter validation.
- **Remediation:** Enforce composite tenant-and-property validation in server function handlers.
- **Status:** RESOLVED (Test: `tests/hotel-setup-center-p0.test.ts` TEST 08)

---

### DEF-005: Setup Center Fake Autosave & Mode Selection Inactivity
- **Severity:** P0
- **Component:** `src/routes/_authenticated/setup.tsx`, `src/lib/hotel-setup.functions.ts`
- **Owning Agent:** `01-repository-auditor`, `02-systems-architect`
- **Symptom:** Mode cards (Guided, Assisted, Enterprise) did not persist; autosave label was static.
- **Root Cause:** State remained in client memory without PostgreSQL mutations or version checking.
- **Remediation:** Repaired PostgreSQL table `hotel_setup_drafts`, added 7-state authoritative autosave engine (`PRISTINE`, `EDITING`, `DIRTY`, `SAVING`, `SAVED`, `SAVE_FAILED`, `CONFLICT`).
- **Status:** VERIFIED_PRODUCTION (8/8 tests pass)

---

### DEF-006: 85-Keys Pilot Provisioning Missing Safe Idempotency
- **Severity:** P0
- **Component:** `src/lib/hotel-setup.functions.ts`
- **Owning Agent:** `04-inventory-crs`
- **Symptom:** Clicking "Run 1-Click Hotel Pilot" repeatedly could create duplicate room numbers or throw primary key conflicts.
- **Root Cause:** Missing `ON CONFLICT (property_id, room_number) DO NOTHING` or pre-check.
- **Remediation:** Added idempotent batch upsert guaranteeing exactly 85 rooms (floors 101-517).
- **Status:** VERIFIED_PRODUCTION (Test: `tests/hotel-setup-center-p0.test.ts` TEST 06)

---

### DEF-007: Fake Cloudflare Edge Secure Hardcoded Indicator
- **Severity:** P1
- **Component:** `src/components/turnstile-widget.tsx`, `src/lib/hotel-setup.functions.ts`
- **Owning Agent:** `14-devops-observability`
- **Symptom:** UI displayed static green "Cloudflare Edge Secure" badge regardless of actual environment status.
- **Root Cause:** Frontend mock component without dynamic backend telemetry.
- **Remediation:** Added `getCloudflareStatus` server function querying active Turnstile, Zone, and D1 credentials.
- **Status:** VERIFIED_PRODUCTION

---

### DEF-008: Premature Auth Bounce on Clerk Session Hydration
- **Severity:** P0
- **Component:** `src/routes/_authenticated/route.tsx`
- **Owning Agent:** `11-experience-frontend`
- **Symptom:** Visiting authenticated routes with a valid Clerk session would occasionally redirect to `/auth` during cold start.
- **Root Cause:** `beforeLoad` evaluated before Clerk client SDK finished asynchronous session hydration.
- **Remediation:** Refactored `_authenticated` layout with `clerkLoaded` and `supabaseChecked` state guards and session loading indicator.
- **Status:** VERIFIED_PRODUCTION

---

### DEF-009: Missing Turnstile Verification on Emergency Auth Form
- **Severity:** P1
- **Component:** `src/routes/auth.tsx`
- **Owning Agent:** `12-security-tenancy`
- **Symptom:** Direct fallback login form could be susceptible to automated credential stuffing.
- **Root Cause:** Fallback form omitted server-verified challenge check.
- **Remediation:** Connected `verifyAuthChallenge` to emergency authentication handler.
- **Status:** VERIFIED (Test: `tests/super-admin-auth.test.ts`)

---

### DEF-010: Missing Documentation Governance Files
- **Severity:** P1
- **Component:** `/docs/*`
- **Owning Agent:** `15-integration-release-lead`
- **Symptom:** Repository lacked central implementation matrix, defect register, OTA status, and ADR documents.
- **Root Cause:** Documentation was scattered across legacy phase files.
- **Remediation:** Generated canonical documentation suite in `/docs/`.
- **Status:** RESOLVED
