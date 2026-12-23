# AI Hotel OS — Phase 1 Implementation Plan

## 1. Executive Summary & Goals

Phase 1 establishes the operational core of **AI Hotel OS**. The goal is a production-grade, self-hostable hotel management platform capable of running full property operations: from tenant creation and property onboarding to room inventory management, front desk check-in/out, direct bookings, housekeeping, billing, and operational reporting.

---

## 2. Phase 1 Scope & Module Breakdown

| Module | Core Deliverables | Exit Gate / Acceptance Criteria |
|---|---|---|
| **Module A: Platform Super Admin** | Global admin dashboard, organization management, hotel registration, user invitation, audit log viewer. | Super admin can onboard an organization, suspend/activate tenants, and view real platform health. |
| **Module B: Hotel Onboarding** | Multi-step setup wizard (property profile, room categories, physical rooms, taxes, policies, staff). | A new hotel can be created transactionally with no duplicate room numbers and complete policy configuration. |
| **Module C: Rooms & Inventory** | Room types, physical rooms, nightly inventory ledger, rate plans, restrictions (min/max stay, CTA/CTD). | Canonical ledger prevents overbooking under concurrent requests; holds expire reliably. |
| **Module D: Reservations & CRS** | Full lifecycle (`DRAFT`, `HELD`, `CONFIRMED`, `CHECKED_IN`, `CHECKED_OUT`, `CANCELLED`, `NO_SHOW`). | Idempotent reservation creation, modification, room assignment, cancellations with audit records. |
| **Module E: Front Desk Operations** | Today's arrivals/departures board, room rack status, walk-in booking, check-in, check-out, room transfers. | Staff cannot assign dirty/blocked rooms; room status stays synchronized with housekeeping. |
| **Module F: Direct Booking Engine** | Responsive guest booking website, date search, rate selection, guest details, tax calculation, pay-at-property. | Guests can book available rooms; server-side availability & price validation stops invalid submissions. |
| **Module G: Guest CRM** | Guest 360 profile, stay history, preferences, communication records, consent tracking, duplicate detection. | PII scrubbed from public endpoints; complete stay timeline visible to front desk and GM. |
| **Module H: Housekeeping & Maintenance**| Housekeeping board, cleaning assignments, room states (`CLEAN`, `DIRTY`, `IN_PROGRESS`, `INSPECTED`, `OUT_OF_ORDER`). | Checkout auto-triggers cleaning tasks; supervisors can approve rooms for occupancy. |
| **Module I: Billing & Folios** | Guest folios, room charges, adjustments, payments, GST compliance, immutable invoices, receipt generation. | All money math uses integer minor units (or exact decimals); invoices sealed upon checkout. |
| **Module J: Hotel Analytics** | Occupancy, ADR, RevPAR, booking source distribution, daily financial summary, CSV exports. | All metrics computed dynamically from actual DB records with accurate empty states. |
| **Module K: OTA Foundation** | Internal OTA models, channel adapter interfaces, local sandbox adapter, webhook receivers. | Core PMS functions 100% when OTAs are disconnected; sandbox adapter proves two-way contract. |
| **Module L: AI Operations Foundation**| Operational insights interface, rule-based anomaly detection, AI concierge/revenue recommendations schema. | No fake AI execution; all recommendations require human staff approval for critical actions. |

---

## 3. Seven-Step Execution Roadmap

```mermaid
flowchart TD
    S1["Step 1: Audit, Architecture, Docs & Monorepo Foundation"] --> S2["Step 2: Database Schema, Prisma, Auth & Tenant Scoping"]
    S2 --> S3["Step 3: Hotel Onboarding, Room Engine & Canonical Inventory"]
    S3 --> S4["Step 4: Reservation Lifecycle, Front Desk & Direct Booking Engine"]
    S4 --> S5["Step 5: Guest CRM, Housekeeping Board, Folios & GST Billing"]
    S5 --> S6["Step 6: OTA Channel Adapter Foundation, Job Queue & Insights"]
    S6 --> S7["Step 7: Verification, Hardening, Docker Compose & Final Tests"]
```

### Step 1: Repository Audit, Architecture & Monorepo Structure
- Validate existing 159 files in `src/` and 65 database tables in `supabase/all_migrations.sql`.
- Complete all 8 architectural and specification blueprints under `docs/`.
- Establish clean monorepo organization matching the target specification (`apps/web`, `apps/api`, `apps/worker`, `packages/*`, `infra/*`).

### Step 2: Database Schema, Migrations & Multi-Tenant Authorization
- Align Prisma and PostgreSQL relational schema with all required entities.
- Implement RBAC guard with 10 roles and property-level tenant scoping.
- Verify that users cannot query or mutate records across different property contexts.

### Step 3: Hotel Onboarding & Canonical Inventory Ledger
- Multi-step onboarding wizard for property settings, room types, and physical rooms.
- Implement inventory ledger with transactional locking (`SELECT FOR UPDATE` or atomic balance decrement).
- Enforce check-out date as exclusive and dates locked to property timezone.

### Step 4: Reservation Lifecycle, Front Desk & Direct Booking
- Front desk workspace with arrivals, departures, occupied, and available room boards.
- Direct booking flow for guests with live rate calculations and idempotency key protection.
- State machine transitions for reservations with automatic inventory hold release.

### Step 5: Guest CRM, Housekeeping & Billing
- Housekeeping board with room states and automated task creation upon guest check-out.
- Folio engine with integer minor currency arithmetic, GST tax lines, and PDF receipts.
- Guest 360 profile linked to reservation history and preferences.

### Step 6: OTA Foundation, Queue Workers & Analytics
- Abstract channel adapter interface (`connect`, `pushAvailability`, `pushRates`, `pullReservations`, `reconcile`).
- Local Sandbox Channel Adapter clearly labeled `SANDBOX` for end-to-end integration validation.
- Background worker for reservation expiration and scheduled sync reconciliation.
- Hotel Analytics dashboard with true database aggregation for ADR, RevPAR, and Occupancy.

### Step 7: Hardening, Docker Compose & Verification
- Docker Compose configuration for standalone self-hosting (`web`, `api`, `worker`, `postgres`, `caddy`).
- Run the 16 critical test scenarios specified in Rule 8.
- Verify zero runtime regressions and compile errors.

---

## 4. Risk Assessment & Mitigations

1. **Overbooking under high concurrency**:
   - *Risk*: Simultaneous booking requests for the last available room.
   - *Mitigation*: Database-level isolation (`SERIALIZABLE` or `SELECT FOR UPDATE` on `inventory_days`), canonical nightly availability counts, and short-lived inventory holds.
2. **Data leakage across hotel tenants**:
   - *Risk*: Malicious or buggy queries retrieving guest/booking data belonging to another hotel.
   - *Mitigation*: Mandatory `property_id` enforcement in base repositories/guards and PostgreSQL Row Level Security as defense-in-depth.
3. **Financial calculation discrepancies**:
   - *Risk*: Floating point rounding errors in multi-day room rates and taxes.
   - *Mitigation*: Strict integer minor units (e.g. cents/paise) or exact decimals, explicit line-item rounding rules, and sealed invoice records.
