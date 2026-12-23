# AI Hotel OS — Phase 6: Application High Availability & Worker Durability

## 1. Zero-Downtime Application Orchestration
- **Health Probes**: Liveness (`/health/liveness`) and Readiness (`/health/readiness`) endpoints checking database connectivity, worker queue health, and memory thresholds.
- **Graceful Shutdown**: Drains active HTTP connections over a 30-second window while allowing ongoing reservations and folio transactions to commit durably before terminating.
- **Durable Worker Leases**: Distributed jobs use lease tokens with heartbeats. Crashed workers trigger automatic lease expiration and bounded requeuing without duplicate booking execution.

## 2. Distributed Outbox & Idempotency
- All inter-service and external distribution domain events are staged in PostgreSQL transactional outboxes.
- Workers process events using at-least-once delivery with strictly idempotent handlers.
