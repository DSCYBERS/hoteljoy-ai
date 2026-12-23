# AI Hotel OS — Database Schema & Data Modeling

## 1. Data Architecture Principles

1. **UUIDv4 Primary Keys**: Globally unique identifiers across all distributed and sharded records.
2. **Strict Multi-Tenant Scoping**:
   - **Global Scope**: `organizations`, `properties`, `users`, `platform_settings`
   - **Property Scope**: `rooms`, `room_types`, `rate_plans`, `inventory_days`, `reservations`, `folios`, `housekeeping_tasks`, `staff_memberships`
3. **Canonical Ledger Model**:
   - Availability is not computed by dynamic ad-hoc joins across reservations at read time.
   - A dedicated `inventory_days` table tracks capacity, booked count, blocked count, and available units per room type per calendar date.
4. **Financial Precision**:
   - All currency values stored as integer minor units (`amount_cents` in paise/cents) or exact `NUMERIC(14, 2)` to eliminate floating-point precision loss.
5. **Audit Logging & Soft Deletes**:
   - Critical records (`reservations`, `payments`, `folios`, `room_types`) use `deleted_at` timestamps.
   - All mutations emit an `audit_logs` record capturing user ID, property ID, action, before/after diffs, and IP address.

---

## 2. Core Entity Relationship Map

```mermaid
erDiagram
    ORGANIZATION ||--o{ PROPERTY : owns
    PROPERTY ||--o{ ROOM_TYPE : configures
    ROOM_TYPE ||--o{ ROOM : contains
    ROOM_TYPE ||--o{ RATE_PLAN : offers
    ROOM_TYPE ||--o{ INVENTORY_DAY : tracks
    PROPERTY ||--o{ GUEST : hosts
    PROPERTY ||--o{ RESERVATION : receives
    GUEST ||--o{ RESERVATION : books
    RESERVATION ||--o{ RESERVATION_NIGHT : spans
    RESERVATION ||--o{ FOLIO : generates
    FOLIO ||--o{ FOLIO_LINE : contains
    FOLIO ||--o{ PAYMENT : records
    ROOM ||--o{ HOUSEKEEPING_TASK : requires
```

---

## 3. Entity Specification

### 3.1 Organization & Property Structure

#### `organizations`
- `id` (UUID, PK)
- `name` (VARCHAR(150), NOT NULL)
- `slug` (VARCHAR(100), UNIQUE, NOT NULL)
- `status` (ENUM: `PENDING`, `ACTIVE`, `SUSPENDED`, DEFAULT `ACTIVE`)
- `created_at` / `updated_at` (TIMESTAMPTZ)

#### `properties`
- `id` (UUID, PK)
- `organization_id` (UUID, FK -> organizations.id, NOT NULL)
- `name` (VARCHAR(200), NOT NULL)
- `code` (VARCHAR(20), NOT NULL) -- Unique within organization
- `timezone` (VARCHAR(50), NOT NULL, e.g. `'Asia/Kolkata'`)
- `currency` (VARCHAR(3), NOT NULL, e.g. `'INR'`)
- `address_line1` / `address_line2` (VARCHAR(255))
- `city` / `state` / `postal_code` / `country` (VARCHAR(100))
- `phone` / `email` (VARCHAR(100))
- `check_in_time` (TIME, DEFAULT `'14:00:00'`)
- `check_out_time` (TIME, DEFAULT `'11:00:00'`)
- `status` (ENUM: `ONBOARDING`, `ACTIVE`, `INACTIVE`)
- `created_at` / `updated_at` (TIMESTAMPTZ)

---

### 3.2 Inventory & Room Engine

#### `room_types`
- `id` (UUID, PK)
- `property_id` (UUID, FK -> properties.id, NOT NULL)
- `name` (VARCHAR(100), NOT NULL)
- `code` (VARCHAR(20), NOT NULL)
- `base_occupancy` (INT, DEFAULT 2)
- `max_occupancy` (INT, DEFAULT 4)
- `base_price_cents` (BIGINT, NOT NULL)
- `amenities` (JSONB)
- `description` (TEXT)
- UNIQUE (`property_id`, `code`)

#### `rooms`
- `id` (UUID, PK)
- `property_id` (UUID, FK -> properties.id, NOT NULL)
- `room_type_id` (UUID, FK -> room_types.id, NOT NULL)
- `room_number` (VARCHAR(20), NOT NULL)
- `floor` (VARCHAR(20))
- `status` (ENUM: `AVAILABLE`, `OCCUPIED`, `OUT_OF_ORDER`, `MAINTENANCE`)
- `cleanliness` (ENUM: `CLEAN`, `DIRTY`, `IN_PROGRESS`, `INSPECTED`)
- UNIQUE (`property_id`, `room_number`)

#### `inventory_days` (Canonical Inventory Ledger)
- `id` (UUID, PK)
- `property_id` (UUID, FK -> properties.id, NOT NULL)
- `room_type_id` (UUID, FK -> room_types.id, NOT NULL)
- `date` (DATE, NOT NULL)
- `total_rooms` (INT, NOT NULL)
- `booked_rooms` (INT, DEFAULT 0)
- `held_rooms` (INT, DEFAULT 0)
- `blocked_rooms` (INT, DEFAULT 0)
- `version` (INT, DEFAULT 0) -- For optimistic locking
- UNIQUE (`property_id`, `room_type_id`, `date`)
- CONSTRAINT `valid_inventory_count` CHECK (`booked_rooms` + `held_rooms` + `blocked_rooms` <= `total_rooms`)

---

### 3.3 Reservations & CRS

#### `reservations`
- `id` (UUID, PK)
- `property_id` (UUID, FK -> properties.id, NOT NULL)
- `guest_id` (UUID, FK -> guests.id, NOT NULL)
- `room_type_id` (UUID, FK -> room_types.id, NOT NULL)
- `assigned_room_id` (UUID, FK -> rooms.id, NULLABLE)
- `confirmation_code` (VARCHAR(30), UNIQUE, NOT NULL)
- `check_in_date` (DATE, NOT NULL)
- `check_out_date` (DATE, NOT NULL)
- `adults` (INT, DEFAULT 1)
- `children` (INT, DEFAULT 0)
- `status` (ENUM: `DRAFT`, `HELD`, `CONFIRMED`, `CHECKED_IN`, `CHECKED_OUT`, `CANCELLED`, `NO_SHOW`)
- `source` (ENUM: `DIRECT_WEB`, `FRONT_DESK`, `OTA_BOOKING_COM`, `OTA_EXPEDIA`, `OTA_SANDBOX`)
- `total_amount_cents` (BIGINT, NOT NULL)
- `tax_amount_cents` (BIGINT, NOT NULL)
- `idempotency_key` (VARCHAR(100), UNIQUE)
- `special_requests` (TEXT)
- `created_at` / `updated_at` (TIMESTAMPTZ)

#### `reservation_nights`
- `id` (UUID, PK)
- `reservation_id` (UUID, FK -> reservations.id, NOT NULL)
- `date` (DATE, NOT NULL)
- `rate_cents` (BIGINT, NOT NULL)
- `tax_cents` (BIGINT, NOT NULL)
- UNIQUE (`reservation_id`, `date`)

---

### 3.4 Billing, Folios & Invoices

#### `folios`
- `id` (UUID, PK)
- `property_id` (UUID, FK -> properties.id, NOT NULL)
- `reservation_id` (UUID, FK -> reservations.id, NOT NULL)
- `status` (ENUM: `OPEN`, `SETTLED`, `CLOSED`, `VOID`)
- `total_charges_cents` (BIGINT, DEFAULT 0)
- `total_payments_cents` (BIGINT, DEFAULT 0)
- `balance_cents` (BIGINT, DEFAULT 0)
- `created_at` / `updated_at` (TIMESTAMPTZ)

#### `folio_lines`
- `id` (UUID, PK)
- `folio_id` (UUID, FK -> folios.id, NOT NULL)
- `category` (ENUM: `ROOM_CHARGE`, `F_AND_B`, `SERVICE`, `TAX`, `DISCOUNT`, `ADJUSTMENT`)
- `description` (VARCHAR(255), NOT NULL)
- `amount_cents` (BIGINT, NOT NULL)
- `tax_rate_percent` (NUMERIC(5,2), DEFAULT 0)
- `hsn_sac_code` (VARCHAR(20))
- `created_by` (UUID, FK -> users.id)
- `created_at` (TIMESTAMPTZ)

#### `payments`
- `id` (UUID, PK)
- `folio_id` (UUID, FK -> folios.id, NOT NULL)
- `amount_cents` (BIGINT, NOT NULL)
- `method` (ENUM: `CASH`, `CARD`, `UPI`, `BANK_TRANSFER`, `DIRECT_BILL`)
- `status` (ENUM: `PENDING`, `COMPLETED`, `FAILED`, `REFUNDED`)
- `reference_number` (VARCHAR(100))
- `processed_at` (TIMESTAMPTZ)

---

### 3.5 Housekeeping & Maintenance

#### `housekeeping_tasks`
- `id` (UUID, PK)
- `property_id` (UUID, FK -> properties.id, NOT NULL)
- `room_id` (UUID, FK -> rooms.id, NOT NULL)
- `assigned_to` (UUID, FK -> users.id, NULLABLE)
- `status` (ENUM: `PENDING`, `IN_PROGRESS`, `COMPLETED`, `INSPECTED`)
- `priority` (ENUM: `LOW`, `NORMAL`, `HIGH`, `URGENT`)
- `type` (ENUM: `TURNOVER`, `STAYOVER`, `DEEP_CLEAN`, `INSPECTION`)
- `notes` (TEXT)
- `started_at` / `completed_at` (TIMESTAMPTZ)

---

### 3.6 OTA Distribution & Synchronization

#### `distribution_channels`
- `id` (UUID, PK)
- `code` (VARCHAR(50), UNIQUE, NOT NULL, e.g. `'BOOKING_COM'`, `'EXPEDIA'`, `'SANDBOX'`)
- `name` (VARCHAR(100), NOT NULL)
- `is_active` (BOOLEAN, DEFAULT TRUE)

#### `channel_connections`
- `id` (UUID, PK)
- `property_id` (UUID, FK -> properties.id, NOT NULL)
- `channel_id` (UUID, FK -> distribution_channels.id, NOT NULL)
- `status` (ENUM: `DISCONNECTED`, `CONNECTING`, `SANDBOX`, `LIVE`, `ERROR`)
- `encrypted_credentials` (TEXT) -- AES-256-GCM encrypted
- `last_sync_at` (TIMESTAMPTZ)
- `error_message` (TEXT)

#### `sync_jobs`
- `id` (UUID, PK)
- `connection_id` (UUID, FK -> channel_connections.id, NOT NULL)
- `job_type` (ENUM: `PUSH_AVAILABILITY`, `PUSH_RATES`, `PULL_BOOKINGS`, `RECONCILE`)
- `status` (ENUM: `QUEUED`, `PROCESSING`, `SUCCESS`, `FAILED`)
- `attempts` (INT, DEFAULT 0)
- `payload` (JSONB)
- `error_log` (TEXT)
- `created_at` / `finished_at` (TIMESTAMPTZ)

---

### 3.7 Audit Logging

#### `audit_logs`
- `id` (UUID, PK)
- `property_id` (UUID, NULLABLE)
- `user_id` (UUID, NULLABLE)
- `action` (VARCHAR(100), NOT NULL)
- `entity_type` (VARCHAR(50), NOT NULL)
- `entity_id` (VARCHAR(100), NOT NULL)
- `before_state` (JSONB)
- `after_state` (JSONB)
- `ip_address` (VARCHAR(45))
- `timestamp` (TIMESTAMPTZ, DEFAULT NOW())
