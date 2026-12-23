# AI Hotel OS — Phase 6: Scalability & Performance Benchmarks

## 1. Benchmarking Targets
- **Direct Search Throughput**: > 500 queries/sec with P95 latency < 150ms.
- **Booking Confirmation**: P99 latency < 350ms under concurrent contention.
- **OTA Event Processing**: > 250 ARI events/sec without unbounded queue buildup.
- **Night Audit**: Full property audit posting completed in < 60 seconds for 500-room property.

## 2. Resource Management
- Index optimization, connection pooling limits (PgBouncer), worker concurrency throttles per property.
