# Phase 12: Unified Guest Service Orchestration & Room Service

### Unified Service Catalog
Property-configured catalog encompassing:
- Room Service & In-Room Dining (linked directly to the canonical Restaurant POS and Kitchen Display System)
- Housekeeping Services (extra towels, bed linen change, turndown service)
- Maintenance Requests (AC temperature adjustment, plumbing, TV assistance)
- Luggage Assistance & Valet Parking
- Spa & Wellness Appointments

### Operational Invariants
1. **Canonical POS / KDS Integration:** Room service orders validate item availability, active kitchen operating hours, and sold-out items against the POS catalog. Submitting an order creates an authentic kitchen ticket.
2. **Deterministic Pricing:** Order charges (including applicable tax and service fees) are posted directly to the guest's canonical PMS folio via idempotent transaction keys (`pos_order_${orderId}`).
3. **No Phantom Fulfillment:** A service request or food order cannot be marked fulfilled by an AI model or predictive timer. Fulfillment requires an explicit acknowledgment event from the responsible department (Kitchen ticket bump, Housekeeping task completion).
