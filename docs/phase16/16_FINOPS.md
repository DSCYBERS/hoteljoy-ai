# Phase 16: Operations FinOps & Infrastructure Cost Attribution

## Granular Unit Cost Attribution
To ensure SaaS margin health and accurate property-level unit economics, fleet infrastructure costs are metered and attributed:

### Cost Components
- **Compute (vCPU/RAM-hours)**: Attributed based on API invocation volume and background worker runtime.
- **Database & Storage (GB-months & IOPS)**: Attributed based on table partition volume, media uploads, and read/write IOPS.
- **Message Queues & Network Bandwidth**: Attributed based on outbound webhook bytes and event traffic.
- **AI Token Consumption**: Attributed based on input/output tokens consumed by guest concierge, staff copilots, and revenue engines.

## Capacity Forecasting
- 30-day and 90-day predictive models estimate infrastructure requirement changes ahead of seasonal travel surges (e.g. Summer holiday peaks, New Year's Eve).
- Autoscaling safety buffers prevent throttling during sudden booking flash sales.
