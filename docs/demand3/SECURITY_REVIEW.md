# AI Hotel OS — Demand Intelligence 3.0: Security & Privacy Review

## 1. Multi-Tenant Isolation
- All demand forecast and scenario simulations strictly require `propertyId`.
- No hotel property can view another property's internal on-the-books (OTB) reservations, proprietary ADR, or booked pickup metrics.
- Regional demand indexes (e.g. search volume and aggregate city arrivals) are shared market indicators, whereas property-level capture curves are scoped per organization tenant.

## 2. Injection & Hallucination Prevention
- AI Analyst inputs are sanitized and passed through strict schema validation using Zod (`z.string().min(2)`).
- The AI Analyst prompt instructs the system to cite only verified URLs from ingested source catalogs and never invent attendance numbers or dates.

## 3. Secret & Credential Safety
- External API tokens (Ticketmaster, PredictHQ) are loaded exclusively via server-side environment variables (`.env`).
- No private API keys or bearer tokens are exposed to client-side bundles or network inspectable TanStack Start RPC responses.
