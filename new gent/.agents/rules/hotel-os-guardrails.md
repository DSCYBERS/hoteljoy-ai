# AI HOTEL OS: permanent project invariants

- This is an **existing** multi-property Hotel Operating System. Never reboot, scaffold over, or replace the implementation without an explicit instruction.
- Preserve existing PMS/CRS/direct-booking/OTA/RMS/AI Revenue Command Center, dashboards, tenant models, role contracts, data, environments and operational workflows.
- The PMS/CRS canonical inventory and reservations are the source of truth; channel providers are external projections with reconciliation and acknowledgements.
- Every property is isolated by verified tenant/property/resource permissions on the server and in workers. UI checks alone are insufficient.
- No fake 'connected', 'success', 'live', 'verified', event, OTA booking, market data, payment, forecast or source-health claims. Label fixtures and simulations.
- Treat OTA integrations separately: Booking.com, Expedia, Agoda, Airbnb, MakeMyTrip/Goibibo, Trip.com and Google Hotels require provider-specific access, agreements, authentication and certification where applicable. Do not bypass or scrape around provider approval.
- Use durable outbox/inbox, deduplication, idempotent handlers, provider rate limits, retries/backoff and reconciliation for outbound ARI and inbound reservations.
- Guard booking inventory using atomic operations and concurrency tests; never allow parallel workers to sell the same remaining inventory.
- Financial mutations, real OTA changes, production deployments and destructive migrations require explicit user authorization and controlled rollout.
- Never expose credentials or personal/guest/payment data in logs, artifacts or commits; do not copy any secret into chat.
- Every visible UI control must do its advertised action or be accurately disabled with a reason. Maintain mobile accessibility and responsive behavior.
- Trace event-discovery data separately from booking-demand forecasts; missing live provider access should render useful diagnostics, not fabricated data.
- Follow existing tech stack where found. Expected historical architecture: Next.js/React/TypeScript, NestJS, PostgreSQL/Prisma, Docker, queues/outbox. Do not introduce a new stack without evidence and ADR.
- Prefer tests before fixes and stage/feature flags for risky changes. Preserve working code and rollback ability.
