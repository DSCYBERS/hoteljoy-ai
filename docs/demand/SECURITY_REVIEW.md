# AI HOTEL OS — Demand Radar Security & Multi-Tenant Review

**Audit Focus:** Multi-Tenant Boundaries, Private Data Isolation, and Attack Vector Mitigations.

---

## 1. Multi-Tenant Isolation Guarantee

1. **Private Hotel Data Inheritance:**
   - On-the-books reservations, historical ADR, and baseline forecasts are strictly scoped by `propertyId` and `organizationId`.
   - A Revenue Manager or Owner from Hotel B can never view Hotel A's private booking pace, OTB totals, or property-specific forecasts.
2. **Public Event Caching Safety:**
   - Discovered events from Ticketmaster or Incredible India are cached centrally in a read-only global partition.
   - Global event data never references or embeds proprietary hotel financial totals.
3. **No Cross-Hotel Contamination in City Benchmarks:**
   - City Explorer displays city-level aggregate metrics (`observedPmsOccRatePct`) only for the user's authorized property, or pooled benchmarks with minimum $K \ge 5$ property aggregation safeguards.

---

## 2. AI Safety & Groundedness Invariants

- **Zero Hallucinated Metrics:** The AI Demand Analyst is prohibited from generating unsupported booking statistics. All explanations cite verified source URLs.
- **RBAC Step-Up:** Payout modifications or automated live pricing updates cannot be executed by AI agents or plugins without human MFA.
