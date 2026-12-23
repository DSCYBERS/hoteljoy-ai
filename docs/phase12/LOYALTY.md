# Phase 12: Loyalty & Membership Experience

### Invariants
1. **Single Source of Truth:** Reuses the existing Phase 5 immutable loyalty ledger. Never creates a competing points balance.
2. **Double-Spend & Replay Prevention:** Point redemptions require an atomic transaction with a unique idempotency key against the loyalty account.
3. **Tier Recognition:** Active tier benefits (e.g. late checkout, complimentary breakfast, welcome amenity) are rendered in the guest portal based on verified membership status.
4. **Cross-Property Multi-Tenant Safety:** Loyalty points and tier rules are evaluated strictly within the authorized brand/organization group.
