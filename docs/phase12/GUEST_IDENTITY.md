# Phase 12: Guest Identity & Reservation Claiming Security

### Non-Negotiable Invariants
1. **Never authorize access by confirmation number alone:** A guest cannot view reservation details, room numbers, folio balances, or digital keys by merely presenting a booking confirmation number or surname.
2. **One-Time Cryptographic Invitation Tokens:** Online check-in and booking claiming links utilize cryptographically random, high-entropy tokens hashed at rest (`SHA-256`) with a strict expiration window (e.g. 72 hours). Once redeemed by an authenticated guest identity, the invitation token is permanently invalidated.
3. **Brute Force & Rate Limiting Protection:** Claiming endpoints enforce strict IP and device rate limits (max 5 failed attempts per hour before a mandatory 30-minute lockout).
4. **Primary Booker vs Accompanying Guest Scoping:** Accompanying guests receive scoped stay access (digital key, room service, concierge) but CANNOT view the primary booker's personal payment cards or alter billing routing without explicit authorization.
5. **Cross-Property / Cross-Tenant Rejection:** Guest access grants are strictly scoped to `(tenantId, propertyId, reservationId)`. Any access attempt targeting another property is blocked immediately.
