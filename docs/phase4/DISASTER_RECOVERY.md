# Phase 4: Hotel Operations — Disaster Recovery & Business Continuity

## 1. Operating Under External Outages

### 1.1 Third-Party OTA Channel Disconnection
- If external OTA APIs (Booking.com, Expedia, Agoda) become unreachable, the internal PMS, Front Desk, Restaurant POS, Kitchen, and Housekeeping continue functioning with zero degradation.
- Channel sync jobs queue durably in `outbox_jobs` with exponential backoff until external connectivity recovers.

### 1.2 AI Service Degradation
- If local or external AI inference fails or is intentionally disabled, all operational workflows fall back seamlessly to standard deterministic rules.
- Check-ins, kitchen orders, and housekeeping task assignments do not depend on AI completion.

### 1.3 Local Network Flaps & Front Desk Continuity
- Check-in and checkout queues maintain transactional integrity.
- Client reconnect triggers state resynchronization against authoritative PostgreSQL tables via Server-Sent Events.

---

## 2. Backup & Restoration Procedures
- Daily point-in-time recovery (PITR) with continuous WAL archiving.
- Night audit automated snapshot created at 02:00 local property time.
- Cold-standby restore verification drill executed every quarter.
