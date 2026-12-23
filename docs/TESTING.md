# AI Hotel OS — Testing Strategy & Verification Suite

## 1. Testing Philosophy & Test Pyramid

Testing in **AI Hotel OS** follows a strict reliability pyramid to guarantee that hospitality operations never experience silent failures, overbooking races, or financial discrepancies:

- **Unit Tests (60%)**: Domain models, rate calculations, GST tax calculations, cancellation policies, status transitions, and encryption utilities.
- **Integration Tests (30%)**: API routes, database transactions, concurrency row-locks, RBAC authorization, and idempotency guarantees.
- **End-to-End Tests (10%)**: Complete guest booking journeys, front-desk check-in/out workflows, and housekeeping dispatch.

---

## 2. Rule 8 Critical Test Matrix (16 Required Scenarios)

| # | Test Scenario | Target Layer | Verification Criteria |
|---|---|---|---|
| **1** | **Create property & staff accounts** | API / DB | Transactional creation of organization, property, and staff with appropriate role assignment. |
| **2** | **Prevent cross-property data access** | Security / API | User assigned to Property A receives `403 Forbidden` attempting to query or modify Property B. |
| **3** | **Create room types & physical rooms** | PMS Core | Room types persist with occupancy limits; duplicate room numbers in the same property are rejected. |
| **4** | **Set rates & availability** | Inventory | Nightly rate updates correctly populate `inventory_days` and reflect on calendar queries. |
| **5** | **Make a direct reservation** | Booking / CRS | Booking engine creates reservation, reduces available room count, and issues confirmation code. |
| **6** | **Reject invalid / unavailable bookings** | CRS / Validation | Requesting check-out before check-in or booking dates with 0 available units is rejected with 400/409. |
| **7** | **Prevent double booking under concurrency** | Concurrency | 5 simultaneous requests for the last remaining room result in exactly 1 success and 4 rejections. |
| **8** | **Confirm, modify & cancel reservations** | Lifecycle | Dates modified recalculate charges; cancellation releases inventory back to available ledger. |
| **9** | **Complete check-in & checkout** | Front Desk | Check-in requires a clean/inspected room; checkout checks zero balance and marks room `DIRTY`. |
| **10**| **Trigger & complete housekeeping tasks**| Housekeeping | Check-out auto-creates cleaning task; completing task updates room status to `CLEAN`. |
| **11**| **Generate & reconcile folio charges** | Financial | Room rates and taxes posted as line items; payments balance folios with 0 cent discrepancy. |
| **12**| **Verify revenue & occupancy calculations**| Analytics | Dynamic SQL aggregates ADR, RevPAR, and occupancy matching manual audit calculations. |
| **13**| **Verify API permission failures** | RBAC | Housekeeping staff cannot modify rate plans; Receptionist cannot alter platform settings. |
| **14**| **Retry reservation without duplication** | Idempotency | Resending booking request with identical `Idempotency-Key` returns original booking without duplicate rows. |
| **15**| **Simulate failed OTA sync & recovery** | Worker / OTA | Network failure logs error; retry mechanism recovers and updates sync status. |
| **16**| **Restart services without data loss** | Persistence | Docker restart test: all created hotels, reservations, and folios remain intact in PostgreSQL. |

---

## 3. Concurrency & Race Condition Verification

To prove overbooking prevention, the test harness executes parallel asynchronous workers against a single room inventory count:

```typescript
describe('Concurrency & Overbooking Protection', () => {
  it('prevents double booking when multiple guests book the last room simultaneously', async () => {
    const propertyId = testProperty.id;
    const roomTypeId = singleAvailableRoomType.id;
    const targetDate = '2026-12-15';

    // 1 room available on targetDate
    await setInventoryAvailability(propertyId, roomTypeId, targetDate, 1);

    // Dispatch 5 concurrent booking requests
    const attempts = Array.from({ length: 5 }).map((_, i) =>
      makeBookingRequest({
        propertyId,
        roomTypeId,
        checkInDate: targetDate,
        checkOutDate: '2026-12-16',
        guestEmail: `guest${i}@example.com`,
      })
    );

    const results = await Promise.allSettled(attempts);
    const successfulBookings = results.filter(r => r.status === 'fulfilled' && r.value.success);
    const rejectedBookings = results.filter(r => r.status === 'fulfilled' && !r.value.success);

    // Exactly 1 booking must succeed
    expect(successfulBookings.length).toBe(1);
    expect(rejectedBookings.length).toBe(4);

    // Inventory count must be exactly 0
    const finalInventory = await getInventory(propertyId, roomTypeId, targetDate);
    expect(finalInventory.available_rooms).toBe(0);
  });
});
```

---

## 4. Test Execution Commands

```bash
# Run unit tests
npm run test:unit

# Run API and tenancy integration tests
npm run test:integration

# Run concurrency and overbooking stress test
npm run test:concurrency

# Run full end-to-end suite
npm run test:e2e
```
