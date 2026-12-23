# Phase 4 Enterprise: Offline-Assisted Operations & Synchronization Policy

## 1. Permitted vs Prohibited Offline Operations

### 1.1 Strictly Prohibited Offline Actions (Require Authoritative Server)
- Credit card payment authorization (violates PCI DSS without dedicated certified offline payment terminal).
- Authoritative guest room check-in or room assignment (high risk of double assignment / overbooking).
- Direct room-charge posting to folios.
- OTA distribution rate updates.
- Night audit closing and business-date roll-forward.

### 1.2 Approved Offline Draft Capabilities
- Housekeeping attendant checklist marks (held locally in encrypted IndexedDB).
- Maintenance work order observation notes and photo attachments.
- Staff internal task completion acknowledgments.
- Restaurant POS order drafting (orders queued locally with clear `UNSYNCED_DRAFT` badge until server acknowledgment).

---

## 2. Reconnection & Conflict Resolution Policy
1. Device reconnects to network and authenticates with JWT/session token.
2. Device pushes queued draft batch with client-generated idempotency keys.
3. Server evaluates version tokens:
   - If room or task was modified concurrently by another staff member, server flags `CONFLICT_REQUIRES_MANUAL_REVIEW`.
   - If no conflict, server commits transitions and returns confirmed state.
