# AI Hotel OS — Browser & Role Journey E2E Verification

## 1. Verified Customer & Staff Journeys

1. **New Hotel Owner Self-Service Journey**:
   - Owner visits `/setup`
   - Turnstile bot challenge passed
   - Mode chosen: `GUIDED_SELF_SERVICE`
   - Legal Entity: Horizon Hospitality International (GSTIN: `29ABCDE1234F1Z5`)
   - Property: Horizon Grand (80 rooms)
   - Rates: ₹6,500/night baseline tariff
   - Banking: State Bank of India (masked `XXXX-XXXX-8912`)
   - Result: 100/100 Readiness Score; workspace provisioned.

2. **Receptionist Daily Arrival Journey**:
   - Receptionist signs in $\to$ navigates to `/reservations`
   - Searches for incoming Booking.com reservation `RES-OTA-9901`
   - Inspects physical room board: Room 101 is `VACANT` and `INSPECTED`
   - Assigns Room 101 $\to$ clicks Check-In
   - Digital key issued $\to$ room occupancy transitions to `OCCUPIED`.

3. **Guest In-Room Dining Journey**:
   - In-house guest logs into `/guest`
   - Views stay status $\to$ orders In-Room Dining (₹1,450)
   - Order received by Kitchen Display $\to$ dispatched
   - Charge posted to guest folio with 5% GST.

4. **Departure & Housekeeping Turnover Journey**:
   - Receptionist attempts checkout $\to$ blocked due to ₹16,082.50 balance
   - Finance Manager settles folio $\to$ checkout succeeds
   - Room 101 transitions to `VACANT` and `DIRTY`
   - Housekeeper receives turnover task $\to$ completes 5-point checklist
   - GM inspects room (score: 99%) $\to$ room becomes `INSPECTED` and `READY`.
