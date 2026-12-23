# AI Hotel OS — Architecture Decision Records (ADRs)

Canonical record of fundamental architectural and structural decisions.

---

## ADR-001: TanStack Start + React 19 + Vite Full-Stack Architecture
- **Date:** 2026-11-19
- **Status:** Accepted / Active
- **Context:** The application was built on TanStack Start (v1.x) with React 19, Vite 8, and Nitro serverless output targeting Vercel (`nodejs24.x`).
- **Decision:** Maintain the native TanStack Start architecture. Do not re-scaffold to Next.js or introduce conflicting frameworks.
- **Consequences:** All server functions must use `createServerFn` with typed middleware. Client components use standard React 19 hooks and `@tanstack/react-router`.

---

## ADR-002: Canonical CRS/PMS PostgreSQL Data Model & Concurrency Control
- **Date:** 2026-11-19
- **Status:** Accepted / Active
- **Context:** Hotels operate multi-unit properties where room inventory, reservations, and folios must be strictly protected against double-booking and concurrent stale updates.
- **Decision:**
  1. The PostgreSQL database serves as the authoritative canonical source of truth for all rooms, rate plans, and reservations.
  2. Implement optimistic concurrency versioning (`configuration_version` / row-level locks) on setup drafts, rate plans, and reservations.
  3. Channel managers and OTAs are external projections that reconcile against this canonical state.
- **Consequences:** Stale client submissions return HTTP 409 Conflict rather than overwriting newer server states.

---

## ADR-003: Clerk React Enterprise Authentication Integration
- **Date:** 2026-11-24
- **Status:** Accepted / Active
- **Context:** User requested migration from Supabase login authentication to Clerk Enterprise Authentication for organization sign-in/sign-up, while keeping the PostgreSQL database and business logic intact.
- **Decision:**
  1. Wrap application root in `<ClerkProvider>` with custom pine (`#102923`) and champagne (`#efd6a5`) luxury styling.
  2. Embed Clerk `<SignIn />` and `<SignUp />` into `/auth`.
  3. Provide smooth hybrid session verification in `_authenticated/route.tsx` to prevent cold-start redirect bounce.
  4. Retain emergency fallback direct login for disaster recovery.
- **Consequences:** Users authenticate via Clerk's enterprise infrastructure with social logins, MFA, and passkey support.

---

## ADR-004: Market Intelligence Resilient Fallback & Authoritative Diagnostics
- **Date:** 2026-11-25
- **Status:** Accepted / Active
- **Context:** When external APIs (e.g. Ticketmaster) or secondary database connection strings (`DATABASE_URL`) are missing or unreachable, the Market Intelligence page previously failed with a generic error card.
- **Decision:**
  1. Decouple data retrieval from model forecasting.
  2. If live external APIs or Neon connection strings are unavailable, fall back to PostgreSQL repository and return clear diagnostics (`INSUFFICIENT_DATA` or `NEEDS_CONFIG`) instead of throwing an unhandled error.
  3. Label all data sources with provenance (`source-backed`, `source-linked`, or `unverified`).
- **Consequences:** Hoteliers can always view their local booking pace and add manual market events even when external API feeds are offline.

---

## ADR-005: 1-Click 85-Keys Staging Pilot Idempotency
- **Date:** 2026-11-19
- **Status:** Accepted / Active
- **Context:** Testing and staging requires realistic, full-scale hotel inventory (85 physical keys across 5 floors).
- **Decision:** Implement `runHotelPilot85Keys` server function with idempotent batch upsert (`ON CONFLICT (property_id, room_number) DO NOTHING`).
- **Consequences:** Provisioning can be safely executed multiple times without duplicate keys or database integrity violations.
