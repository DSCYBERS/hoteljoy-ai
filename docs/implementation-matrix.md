# AI Hotel OS — Implementation Matrix

Authoritative inventory and operational readiness matrix across all system components.

**Classification Schema:**
- `VERIFIED LIVE`: Tested and confirmed running on production infrastructure.
- `VERIFIED SANDBOX`: Verified with real credentials in isolated sandbox environment.
- `TESTED LOCAL`: Passed automated local integration / unit tests.
- `IMPLEMENTED UNVERIFIED`: Code present in repo, but awaiting external partner credentials/certification.
- `BLOCKED EXTERNAL`: Requires commercial contract, partner onboarding, or production API keys.
- `STUB / BROKEN`: Incomplete implementation or runtime failure identified in defect register.

---

## 1. Routes & User Interfaces

| Route | Function | RBAC Role | Status | Evidence / Test |
|---|---|---|---|---|
| `/` | Landing & Editorial Showcase | Public | `VERIFIED LIVE` | HTTP 200 on `https://hoteljoy-ai-main.vercel.app` |
| `/auth` | Clerk Enterprise Authentication | Public | `VERIFIED LIVE` | Clerk `<SignIn />` & `<SignUp />` active on live domain |
| `/dashboard` | Operations & GM Executive Hub | `maintenance`+ | `TESTED LOCAL` | AppShell role-ranked layout verified |
| `/setup` | 12-Step Hotel Setup Center | `hotel_owner` | `VERIFIED LIVE` | 8/8 tests pass (`tests/hotel-setup-center-p0.test.ts`) |
| `/ai-manager` | AI Hospitality Concierge & Copilot | `receptionist`+ | `TESTED LOCAL` | `tests/phase9-cognitive-hotel-intelligence.test.ts` |
| `/reservations` | PMS Reservation Grid & Booking | `receptionist`+ | `TESTED LOCAL` | Database-backed queries in `src/routes/reservations.tsx` |
| `/rooms` | Physical Rooms & Housekeeping | `housekeeping`+ | `TESTED LOCAL` | 85-Keys staging pilot & physical room queries |
| `/guests` | Guest Profiles & Stay History | `receptionist`+ | `TESTED LOCAL` | Supabase `guests` relation integration |
| `/billing/invoices` | Folios & Invoicing Engine | `receptionist`+ | `TESTED LOCAL` | `tests/financial-folio.test.ts` |
| `/corporate/companies` | B2B Accounts & Corporate Rates | `receptionist`+ | `TESTED LOCAL` | Corporate ledger endpoints in `src/routes/...` |
| `/market` | Event & Market Intelligence | `receptionist`+ | `VERIFIED LIVE` | Provenance diagnostics active on https://aihotelos.dscyber.in/market |
| `/ota` | OTA Channel Hub & ARI Sync | `general_manager`+ | `IMPLEMENTED UNVERIFIED` | Schema defined; external partner access pending |
| `/saas/white-label` | White Label Domain & Branding | `hotel_owner` | `TESTED LOCAL` | `tests/white-label-production-v3.test.ts` |
| `/saas/tenants` | Multi-Tenant Fleet Command | `super_admin` | `TESTED LOCAL` | `tests/phase5-enterprise-saas.test.ts` |

---

## 2. Backend APIs & Server Functions

| Function / API | File | Method | Status | Verification Notes |
|---|---|---|---|---|
| `getSetupDraft` | `src/lib/hotel-setup.functions.ts` | GET | `VERIFIED LIVE` | Reads `hotel_setup_drafts` with tenant isolation |
| `saveSetupStepDraft` | `src/lib/hotel-setup.functions.ts` | POST | `VERIFIED LIVE` | Optimistic concurrency (409 conflict detection) |
| `runHotelPilot85Keys` | `src/lib/hotel-setup.functions.ts` | POST | `VERIFIED LIVE` | Idempotently provisions 85 rooms (floors 1-5) |
| `getCloudflareStatus` | `src/lib/hotel-setup.functions.ts` | GET | `VERIFIED LIVE` | Authoritative diagnostics against Cloudflare zone |
| `getMe` | `src/lib/auth.functions.ts` | GET | `TESTED LOCAL` | Combines Supabase RBAC roles with Clerk profile |
| `getMarketIntel` | `src/lib/market.functions.ts` | GET | `TESTED LOCAL` | Safe Neon/Supabase fallback + source error logging |
| `scanCityEvents` | `src/lib/market.functions.ts` | POST | `TESTED LOCAL` | Uses OpenRouter AI gateway + Ticketmaster probe |
| `verifyAuthChallenge` | `src/lib/auth-security.functions.ts` | POST | `TESTED LOCAL` | Cloudflare Turnstile token validation |
| `createDirectBooking` | `src/lib/booking.server.ts` | POST | `TESTED LOCAL` | Atomic reservation lock to prevent overbooking |

---

## 3. Database Models (PostgreSQL)

| Model / Table | Primary Key | Tenancy Key | Status | Verification Evidence |
|---|---|---|---|---|
| `hotel_setup_drafts` | `id` (UUID) | `tenant_id` | `VERIFIED LIVE` | Deployed and verified with version checks |
| `hotel_domain_verifications` | `id` (UUID) | `tenant_id` | `VERIFIED LIVE` | DNS verification table in production Supabase |
| `rooms` | `id` (UUID) | `property_id` | `VERIFIED LIVE` | 85 rooms staged and queried |
| `room_types` | `id` (UUID) | `property_id` | `VERIFIED LIVE` | Base pricing and multipliers intact |
| `reservations` | `id` (UUID) | `tenant_id` | `TESTED LOCAL` | Concurrency and date-range overlap tests |
| `market_settings` | `id` (UUID) | `owner_user_id` | `TESTED LOCAL` | Target city & notification thresholds |
| `market_events` | `id` (UUID) | `owner_user_id` | `TESTED LOCAL` | Ingested events with impact scores & multipliers |
| `market_event_scans` | `id` (UUID) | `owner_user_id` | `TESTED LOCAL` | Scan execution logs and audit records |

---

## 4. Third-Party Integrations

| Provider | Category | Required Credentials | Status | Blocker / Requirement |
|---|---|---|---|---|
| **Clerk** | Authentication | `CLERK_PUBLISHABLE_KEY`, `CLERK_SECRET_KEY` | `VERIFIED LIVE` | Active in production |
| **Cloudflare** | Edge Security / Turnstile | `CLOUDFLARE_ZONE_ID`, `TURNSTILE_SITEKEY` | `VERIFIED LIVE` | Active in production |
| **Supabase** | PostgreSQL & Storage | `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY` | `VERIFIED LIVE` | Active in production |
| **OpenRouter / Gemini** | AI Copilot & Automation | `OPENROUTER_API_KEY` | `VERIFIED LIVE` | Active in production |
| **Ticketmaster** | Event Discovery | `TICKETMASTER_API_KEY` | `BLOCKED EXTERNAL` | Key not configured in `.env` |
| **Booking.com** | OTA Distribution | Partner API Token, Property ID | `BLOCKED EXTERNAL` | Partner contract & certification required |
| **Expedia** | OTA Distribution | Partner Central API Credentials | `BLOCKED EXTERNAL` | Expedia Group Connectivity Partner agreement |
| **Agoda** | OTA Distribution | YCS Channel Manager API Keys | `BLOCKED EXTERNAL` | Agoda Connectivity Partner onboarding |
| **Airbnb** | OTA Distribution | Airbnb Partner OAuth2 | `BLOCKED EXTERNAL` | Airbnb Software Partner API access |
| **MakeMyTrip** | OTA Distribution | IngoMMT Partner API | `BLOCKED EXTERNAL` | MMT Enterprise integration contract |
| **Google Hotels** | Metasearch | Google Hotel Center Feed ID | `BLOCKED EXTERNAL` | Google Hotel Center feed approval |
