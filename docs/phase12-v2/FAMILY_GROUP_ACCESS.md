# Family & Group Delegated Access Model — Phase 12 V2

### 1. Multi-Guest Sharing Paradigm
Modern hospitality requires allowing family members, event organizers, or business colleagues to access room amenities without exposing financial folios or giving administrative control over the booking.

### 2. Delegated Grant Lifecycle
1. **Initiation:** The `PRIMARY_BOOKER` requests an invitation token specifying:
   - Target recipient email or phone
   - Relationship role (`ACCOMPANYING_GUEST`, `FAMILY_MEMBER`, `CORPORATE_TRAVELER`)
   - Explicitly granted scopes (`REQUEST_KEY`, `ORDER_SERVICES`, `VIEW_RESERVATION`)
   - Max spend allowance for room-billed services (or `ZERO` / personal card only)
2. **Acceptance:** The companion accepts the invitation via the Guest Super App, binding the grant to their own `GUEST_PORTAL_ACCOUNT`.
3. **Capacity Invariant:** Total active grants cannot exceed room physical max occupancy (e.g. 2 for Standard King, 4 for Executive Suite).
4. **Independent Revocation:**
   - The Primary Booker or Front Desk can revoke an accompanying guest's grant at any time without invalidating the reservation or primary keys.
   - Upon revocation, companion digital keys are instantly revoked, and pending service orders placed by the companion transition to `HOLD_REVIEW`.
   - Companion folio access is immediately terminated.
