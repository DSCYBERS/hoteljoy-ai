# AI Hotel OS — Phase 6: Observability, OpenTelemetry & SLO Engine

## 1. Unified Telemetry Model
- **OpenTelemetry Standard**: Distributed trace propagation across HTTP requests, database transactions, and asynchronous worker jobs.
- **Metrics**: Standard Prometheus scrape endpoints exporting latency percentiles (P50, P95, P99), queue backlogs, replication lag, and booking throughput.
- **Structured Logs**: JSON logs tagged with `trace_id`, `correlation_id`, `property_id`, and `tenant_id` with automatic regex scrubbing of card numbers, tokens, and PII.

## 2. Service-Level Objectives (SLOs) & Error Budgets
- **API Availability**: 99.95% availability target for direct booking and PMS operations.
- **Booking Confirmation Latency**: 95% of confirmed bookings processed within 350ms.
- **Queue Age**: 99% of background events dispatched in under 5 seconds.
- **Tier-Specific Error Budgets**: Tracked separately for Starter, Business, and Enterprise plans.
