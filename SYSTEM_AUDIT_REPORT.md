# AI Hotel OS — System Audit & Feature Integration Report

**Audit Date:** 2026-12-08  
**Scope:** Full-repository intelligence audit, route/button/API interlinking audit, security review, and Smart Room QR & Digital Guest Concierge integration.

---

## 1. Capability Classification Matrix (Before & After)

| Module / Surface | Initial Classification | Verified Findings | Current Status / Action Taken |
|---|---|---|---|
| **Smart Room QR Portal** (`src/routes/guest.tsx`, `guest.v2.tsx`) | UI-only / Hardcoded Demo | Contained static `"Grand Horizon Resort"`, `"Elena"`, `setTimeout` simulated AI, and hardcoded `$24`/`$61.60` items. | **Replaced & Implemented**: Real `/r/$qrToken` portal (`src/routes/r.$qrToken.tsx`) + `/guest` launcher backed by Neon PostgreSQL & Supabase PMS. |
| **Room QR Management** (`src/routes/_authenticated/rooms.tsx`) | Missing (`qrcode` pkg unused) | `qrcode` package was installed in `package.json` with zero callers. | **Implemented**: QR generation, PIN issuance/reset, rotation, revocation, scan telemetry, and printable tent cards (`src/lib/room-qr.functions.ts`). |
| **In-Room Dining & KDS** (`src/lib/operations/restaurant-pos.server.ts`, `kitchen.server.ts`, `operations.command.tsx`) | Backend-only / Ephemeral In-Memory | `ROOMS_STORE`, `ordersStore`, and `ticketsStore` used ephemeral JS `Map`s instead of DB persistence; no admin menu builder existed. | **Implemented (Room QR Pipeline)**: Persistent `pos_outlets`, `pos_menu_categories`, `pos_menu_items`, `pos_orders`, `pos_order_lines`, `kitchen_tickets` in Neon + `/fnb/menu` Admin Menu Builder & Live Kitchen Queue + idempotent `folio_charges` posting. (`operations.command.tsx` legacy `ROOMS_STORE` remains documented.) |
| **Wi-Fi Credentials & QR** | Missing (Static String) | Static `"GrandHorizon_Guest"` string existed in demo files. | **Implemented**: `property_wifi_profiles` with AES-256-GCM encrypted passwords (`src/lib/room-qr/crypto.server.ts`), floor scoping, stay-gated reveal, and `WIFI:` scan-to-join QR generation. |
| **Nearby Attractions & Distance** | Missing | Only city-level demand radar events existed (`market_events`). | **Implemented**: `nearby_attractions` with property coordinate origin, Haversine + optional Google Distance Matrix verification (`src/lib/room-qr/geo.server.ts`), walk/drive ETAs, and Google Maps directions links. |
| **Custom Requests & Auto-Dispatch** | Disconnected / In-Memory | `guest_service_requests` SQL existed without UI or downstream dispatch. | **Implemented**: `classifyServiceRequest` (`src/lib/room-qr/routing.server.ts`) routes requests to `HOUSEKEEPING`, `MAINTENANCE`, `KITCHEN`, `IT_WIFI`, `BELL_DESK`, `CONCIERGE`, or `FRONT_DESK` and spawns linked Supabase `housekeeping_tasks` / `maintenance_tickets`. |
| **AI Concierge & Human Takeover** | Disconnected / Hardcoded | `AiConciergeEngine` used switch-case strings; `/api/chat` (`src/routes/api/chat.ts`) had a `ReferenceError: session is not defined` bug. | **Repaired & Implemented**: Fixed `src/routes/api/chat.ts`; added grounded Gemini multilingual concierge (`src/lib/room-qr/concierge-ai.server.ts`), prompt-injection/privacy/financial guards, and `/concierge/inbox` with human takeover + hidden internal staff notes. |
| **Guest CRM & Pagination** (`src/routes/_authenticated/guests.index.tsx`) | Partially Functional / Broken Edit | Missing `Button` import, missing `totalCount`, invalid `disabled` prop on `<a>`. | **Repaired**: Restored `Button` & `totalCount`, fixed pagination controls, and reset page on filter changes. |
| **Reservations Quick Check-In/Out** (`src/routes/_authenticated/reservations.tsx`) | Broken Quick Action | Clicking `"Check in"` / `"Check out"` passed `{ id, status }` without required Zod fields (`guest_id`, `check_in`, `check_out`). | **Repaired**: Passes full required fields and automatically revokes active `guest_access_sessions` on `checked_out`/`cancelled`/`no_show` (`src/lib/hotel.functions.ts`). |
| **Housekeeping & Maintenance Forms** (`housekeeping.tsx`, `maintenance.tsx`) | Broken Optional Fields | Blank `room_id`/`assignee_id` sent `""` to `.uuid().optional()` Zod validators. | **Repaired**: Normalizes empty strings to `undefined` before submission. |
| **Auth Route Search Contract** (`src/routes/auth.tsx`) | Broken TS Contract | Required `search.mode` key broke `<Link to="/auth" />` across marketing & shell routes. | **Repaired**: Typed `mode?: "signin" | "signup"` as optional; updated `vercel.json` CSP for Clerk SDK/iframes/workers. |
| **SaaS Tenant Fleet** (`src/routes/_authenticated/saas.tenants.tsx`) | UI-only (`DEMO_TENANTS`) | Renders static `DEMO_TENANTS` array (`org_palm_oasis_goa`, etc.). | **Classified UI-only**: Documented as remaining legacy demo surface pending live multi-tenant subscription aggregation. |
| **Supabase Project (`ahrrfqjoinzyredrxtps`)** | **Resolved & Operational** | Previous host `lsaiumxlcanxqdlsijxb.supabase.co` failed DNS (`ENOTFOUND`). Switched to `ahrrfqjoinzyredrxtps.supabase.co` (`DSCYBER`, Postgres 17), synced env vars/CSP, applied core migrations (88 `public` tables), provisioned `admin@dscyber.in` (`super_admin`), and verified `check-production-backend.mjs --force` (`exit 0`). | **Deployed Live** (`https://aihotelos.dscyber.in`, `dpl_FL35ZmUYW4E66m1D2EjzHJVuQdZT`). |

---

## 2. Route & API Registry (New & Repaired Surfaces)

| Path / Endpoint | Type | Auth Boundary | Backing Store |
|---|---|---|---|
| `/r/$qrToken` | Public + Stay-Verified Mobile Portal | Public preview -> `hotel_guest_session` HttpOnly HMAC cookie | Neon + Supabase |
| `/guest`, `/guest/v2` | Guest Portal Launcher | Public | Redirects/routes to `/r/$qrToken` |
| `/api/room-qr/$action` (`preview`, `verify`, `state`, `order`, `request`, `chat`, `checkout`, `logout`) | HTTP JSON API | Rate-limited token + HMAC session verification | Neon + Supabase |
| `/api/chat` | Staff AI Manager Stream | Better Auth / Clerk / Supabase JWT | Neon + Supabase + Gemini |
| `/_authenticated/rooms` | Staff Room Inventory & QR Studio | `requireSupabaseAuth` (`housekeeping`+ view, `receptionist`+ PIN/QR, `general_manager`+ revoke) | Supabase + Neon |
| `/_authenticated/fnb/menu` | F&B Menu Builder & Live KDS | `requireSupabaseAuth` (`restaurant_staff`+) | Neon |
| `/_authenticated/settings/concierge` | Property Wi-Fi, Coords, Nearby Places, Facilities & KB | `requireSupabaseAuth` (`general_manager`+) | Neon + Supabase |
| `/_authenticated/concierge/inbox` | Live Guest Inbox, AI Takeover, Requests & Checkouts | `requireSupabaseAuth` (`receptionist`+) | Neon + Supabase |
| `/_authenticated/dashboard/guest-experience` | Live Guest Experience Command Center | `requireSupabaseAuth` | Neon |

---

## 3. Security Findings Summary

1. **QR Token Anti-Enumeration**: Uses 128-bit `randomBytes(16).toString('base64url')` (`public_code`) + SHA-256 `token_hash`; never exposes sequential room numbers as tokens.
2. **Stay-Lifecycle Access Control**: Private Wi-Fi passwords, folio lines, room ordering, service requests, and chat require active stay verification (`checked_in` reservation in that `room_id`). Sessions automatically expire at checkout or upon QR rotation/revocation.
3. **Brute-Force Lockout**: `qr_verify_rate_limits` locks verification for 15 minutes after 5 failed attempts per `(qr_code_id, ip_hash)`.
4. **Wi-Fi Credential Confidentiality**: Passwords are encrypted with AES-256-GCM (`encryptSecret`), masked in admin queries, omitted from public previews, and omitted from LLM system prompts.
5. **AI Concierge Guardrails**: Prompt-injection detection, cross-guest privacy blocking, and automatic escalation/human takeover for billing/refund/rate-override requests (`hotel-tool-registry.server.ts`).
6. **Hardcoded Supabase Fallback Literals (`src/integrations/supabase/client.server.ts`)**: Removed hardcoded legacy URL/key fallbacks from `client.server.ts` during rotation to `ahrrfqjoinzyredrxtps`; server client now strictly requires `SUPABASE_URL` / `VITE_SUPABASE_URL` and `SUPABASE_SERVICE_ROLE_KEY` / `SUPABASE_SECRET_KEY`.
