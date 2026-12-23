# Staging Pilot (85 Keys) — Provisioning & Idempotence Verification

## 1. Overview
The "Run 1-Click Hotel Pilot (85 Keys)" button executes a complete physical hotel provisioning workflow inside PostgreSQL.

## 2. Inventory Allocation Matrix
- **Floor 1:** 101 – 117 (17 Standard Rooms, Base Rate ₹4,500)
- **Floor 2:** 201 – 217 (17 Standard Rooms, Base Rate ₹4,500)
- **Floor 3:** 301 – 317 (17 Deluxe Rooms, Base Rate ₹7,500)
- **Floor 4:** 401 – 417 (17 Deluxe Rooms, Base Rate ₹7,500)
- **Floor 5:** 501 – 517 (17 Executive Suites, Base Rate ₹14,000)
- **Total Physical Room Count:** Exactly **85 distinct keys**.

## 3. Idempotence Guarantee
- The provisioning engine queries existing room numbers before executing inserts.
- Existing rooms are filtered out via `Set<string>` exclusion.
- On subsequent clicks: `newlyCreated = 0`, `totalRooms = 85`.
- No duplicated room numbers or orphaned keys are ever created.

## 4. Verification Evidence
- Tested in `tests/hotel-setup-center-p0.test.ts` (TEST 06).
- Direct PostgreSQL verification confirmed 85 rows present in the `rooms` table.
- Verified status transition on setup draft: `fixture_key: 'PALM_OASIS_85_KEYS_PILOT'`, `status: 'READY_FOR_AUDIT'`.
