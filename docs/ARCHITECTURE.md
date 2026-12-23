# AI Hotel OS — Technical Architecture Blueprint

## 1. System Vision & Architecture Principles

**AI Hotel OS** is a self-hostable, multi-tenant, multi-property enterprise hospitality operating system. It unifies Property Management (PMS), Central Reservations (CRS), Direct Booking Engine, Guest 360 CRM, Housekeeping, Maintenance, Financial Billing/Invoicing, Analytics, and OTA Channel Distribution into one cohesive, auditable platform.

### Core Architectural Invariants:
1. **Multi-Tenant Isolation by Design**: Hierarchy strictly partitioned from Platform Super Admin down to Organizations, Properties, and physical rooms. No user or query may leak data across properties.
2. **Canonical Inventory Ledger**: Inventory is modeled as discrete nightly records per room type and physical room. Overbooking is prevented via transactional isolation and atomic state transitions, never client-side checks alone.
3. **Financial Immutability**: All folios, charges, taxes, and payments use integer minor units (or exact decimals), never floating point. Invoices and tax reports are permanently sealed once issued.
4. **Offline & Self-Hostable Capability**: Fully operable on standard PostgreSQL and Node.js/Docker runtimes without mandatory external SaaS dependencies.
5. **OTA Integrity**: OTA connectors must have honest state reporting (`DISCONNECTED`, `SANDBOX`, `LIVE`). No fake live syncs or mock indicators presented as real partner connections.

---

## 2. Monorepo Structural Layout

The repository is structured to separate concerns while maximizing shared domain models and UI components:

```
hoteljoy-ai/
├── apps/
│   ├── web/               # Next.js / TanStack React web application (Admin PMS + Guest Booking Engine)
│   ├── api/               # NestJS / REST backend services (Domain logic, RBAC, Validation)
│   └── worker/            # PostgreSQL-backed worker (Queue consumer for emails, auto-cancels, syncs)
├── packages/
│   ├── shared/            # Shared DTOs, domain types, enums, constants, financial math
│   ├── database/          # Prisma schema, migrations, connection management, seed scripts
│   ├── ui/                # Shared UI design system (shadcn/Radix components, icons, theme tokens)
│   └── config/            # Shared ESLint, Prettier, TypeScript, Tailwind configurations
├── infra/
│   ├── docker/            # Dockerfiles & docker-compose.yml for full self-hosted deployment
│   └── monitoring/        # Health checks, Prometheus/Grafana metrics, structured logging
├── docs/                  # Architectural specs, API documentation, testing, and deployment plans
├── supabase/              # Supabase PostgreSQL schema, migrations, and Edge functions
└── tests/                 # End-to-end integration and concurrency test suites
```

---

## 3. Multi-Tenant Organizational Hierarchy

The system defines 4 hierarchical operational tiers:

```
[ PLATFORM ] (Global platform configuration, tenant onboarding, subscription entitlements, global audit logs)
     │
     └── [ ORGANIZATION / HOTEL GROUP ] (e.g. "Heritage Hotels Group", central policies, shared loyalty)
              │
              └── [ PROPERTY / HOTEL ] (e.g. "Grand Heritage Palace", timezone, currency, address, taxes)
                       │
                       ├── Room Types (Deluxe, Suite, Executive)
                       │       └── Physical Rooms (Room 101, Room 102, Room 201)
                       ├── Inventory Ledger (Available, Reserved, Blocked, Out-of-Order per night)
                       ├── Rate Plans (Standard EP, Bed & Breakfast CP, Non-Refundable)
                       ├── Reservations & CRS (Direct, Front Desk, OTA)
                       ├── Folios & Billing (Guest Folio, Master Corporate Account, Invoices, GST)
                       ├── Housekeeping & Maintenance (Cleanliness state, inspections, repair tickets)
                       └── Staff Memberships (Property-specific roles and permissions)
```

---

## 4. Role-Based Access Control (RBAC) Matrix

The system implements 10 distinct roles with server-enforced permissions:

| Role | Scope | Key Permissions & Responsibilities |
|---|---|---|
| **1. Platform Super Admin** | Global Platform | Bootstrap system, create/approve organizations, view cross-system health & audit events. |
| **2. Organization Owner** | Organization | Add/manage properties, manage organization billing, assign General Managers. |
| **3. Property General Manager** | Property | Full operational authority over property settings, staff, rates, financial overrides, reports. |
| **4. Front Desk / Receptionist**| Property | Today's arrivals/departures, room assignments, check-in, check-out, walk-in bookings, folio payments. |
| **5. Reservations Manager** | Property / Org | Manage CRS reservations, rate overrides, group bookings, cancellation waivers. |
| **6. Revenue Manager** | Property | Pricing strategy, rate plans, restrictions (min/max stay, CTA/CTD), yield optimization. |
| **7. Housekeeping Supervisor** | Property | Assign cleaning tasks, inspect rooms, update clean/inspected status, manage lost & found. |
| **8. Housekeeping Staff** | Property | View assigned rooms, update status to `IN_PROGRESS` or `CLEAN`, report maintenance issues. |
| **9. Accountant / Cashier** | Property | Post adjustments, review daily cash/bank settlements, generate GST tax invoices, night audit. |
| **10. Guest** | Self / Booking | Search availability, book direct, view own reservation, manage preferences, view bill. |

---

## 5. Core Operational Workflows (End-to-End)

```mermaid
sequenceDiagram
    autonumber
    actor Guest
    actor FrontDesk
    participant Engine as Direct Booking / CRS
    participant Inv as Inventory Ledger
    participant PMS as PMS Core & Folio
    participant HK as Housekeeping Board

    Guest->>Engine: Search Stay Dates & Room Type
    Engine->>Inv: Query Available Inventory (Row-Locked)
    Inv-->>Engine: Available Rooms Confirmed
    Guest->>Engine: Confirm Booking (Idempotency Key)
    Engine->>PMS: Create Reservation (Status: CONFIRMED)
    PMS->>Inv: Deduct Nightly Inventory Units

    Note over FrontDesk,PMS: On Arrival Date
    FrontDesk->>PMS: Open Arrival Board
    FrontDesk->>HK: Verify Room Clean/Inspected
    FrontDesk->>PMS: Assign Physical Room & Execute Check-In
    PMS->>PMS: Transition Status -> CHECKED_IN
    PMS->>PMS: Open Guest Folio (Post Room + Tax Charges)

    Note over FrontDesk,PMS: On Departure Date
    FrontDesk->>PMS: Review Folio Charges & Record Payment
    FrontDesk->>PMS: Execute Check-Out
    PMS->>PMS: Close Folio & Seal Invoice
    PMS->>HK: Trigger Automated Cleaning Task (Room -> DIRTY)
    PMS->>Inv: Release Physical Room Assignment
```

---

## 6. Technology Stack Justification

- **Next.js & React 19 / TanStack**: High performance SSR for public booking pages (optimal Core Web Vitals and SEO), with reactive single-page app responsiveness for front desk operations.
- **NestJS / REST Backend**: Robust domain-driven architecture with dependency injection, strict DTO validation (`class-validator`), unified exception filters, and modular testability.
- **PostgreSQL & Prisma / Supabase**: Strong relational consistency, foreign key constraints, ACID transaction isolation, and row-level security.
- **Worker Service**: Standalone background processor for time-sensitive scheduled tasks (night audit, reservation expiry after hold timeout, email/SMS notifications, and scheduled OTA sync jobs).
- **Tailwind CSS v4 & Radix / shadcn**: Production design system styled with deep navy (`#0B132B`), slate tones, and warm hospitality accents, meeting WCAG AA accessibility standards.
