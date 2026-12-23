# Phase 8 — Regional Deployment & International Cloud
## Region-Aware Infrastructure, One Authoritative Writer & Leader Fencing

### 1. Multi-Region Data Isolation Strategy

- Each hotel property is pinned to a primary **Home Region** (e.g. `us-east-1`, `eu-central-1`, `ap-southeast-1`, `me-central-1`).
- All transactional writes (reservations, cancellations, check-in, folios, room payments) are processed **exclusively by the Home Region database**.
- Secondary regions maintain asynchronous read replicas for low-latency reporting and advisory global searches.

### 2. Leader Fencing & Split-Brain Prevention

- During network partition between regions or cloud availability zones:
  - Fencing tokens (monotonically increasing generation epoch) guarantee that only the acknowledged leader processes bookings.
  - If a regional failover occurs, the previous primary is demoted to read-only before the new primary is promoted.
  - Dual-master / active-active writes on the same hotel property are barred.
