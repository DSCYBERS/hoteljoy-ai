# AI Hotel OS — Phase 6: Enterprise Infrastructure Architecture

## 1. Overview & Profiles
The AI Hotel OS infrastructure is designed for 24/7 mission-critical operations with zero mandatory paid hotel software licensing dependencies. It supports two deployment profiles:

### Starter Profile (Single Host / VPS)
- **Host**: Single Linux VM or dedicated server (e.g. 4 vCPU, 16GB RAM, NVMe SSD).
- **Reverse Proxy**: Caddy v2 with automated Let's Encrypt / ZeroSSL HTTPS and rate limiting.
- **Compute**: Docker Compose orchestrating Next.js Web, NestJS API, and durable background workers.
- **Database**: Single PostgreSQL 16 primary instance with local WAL archiving.
- **Backups**: Encrypted offsite backups to S3-compatible object storage (e.g. Cloudflare R2, MinIO, Wasabi) with daily automated restore drills.
- **Monitoring**: OpenTelemetry Collector, Prometheus, and Grafana.

### Enterprise Profile (Replicated Multi-Host)
- **Compute**: Independent application replicas behind redundant load balancers.
- **Database**: PostgreSQL Primary + streaming physical replication standby with automated health monitoring and supervised failover runbooks.
- **Workers**: Coordinated worker pool with distributed heartbeat leases, partition safety, and dead-letter queues.
- **Observability**: Distributed tracing (Tempo/Jaeger), metrics (Prometheus), structured logs (Loki) via OpenTelemetry Collector.
- **Recovery**: Point-in-time recovery (PITR) with continuous WAL streaming, multi-region encrypted cold storage, and measured RPO (< 5 min) / RTO (< 15 min).

## 2. Invariant Rules
1. Never allow two PostgreSQL primaries to accept conflicting authoritative writes (split-brain defense).
2. Database and internal worker networks are isolated and never exposed to the public internet.
3. Every external service interaction (OTA, payment gateway, webhooks) must be bounded by timeouts and circuit breakers.
