# Phase 17: Commercial API Contracts & Schemas
## Endpoints, Request/Response DTOs & Validation Schemas

### 1. Market Intelligence & Accounts
- `GET /api/v1/commercial/hotels`: List verified market hotel records with filters for city, country, category, room count.
- `POST /api/v1/commercial/hotels/research`: Ingest or update hotel intelligence with evidence sources and confidence scores.
- `GET /api/v1/commercial/accounts/:id`: Get full commercial account identity graph, relationships, and property links.

### 2. Leads & Outreach Compliance
- `POST /api/v1/commercial/leads`: Ingest new B2B sales lead.
- `POST /api/v1/commercial/leads/:id/qualify`: Evaluate ICP scoring, requirement fit, and buying authority.
- `POST /api/v1/commercial/outreach/evaluate`: Check communication eligibility against CAN-SPAM, ICO, TRAI, and suppression registry.

### 3. CRM & Opportunities
- `GET /api/v1/commercial/opportunities`: List pipeline opportunities with stage, owner, and forecast category.
- `POST /api/v1/commercial/opportunities`: Create new sales opportunity.
- `POST /api/v1/commercial/opportunities/:id/transition`: Transition opportunity stage with prerequisite validation.

### 4. Demos & Capability Truth
- `POST /api/v1/commercial/demos`: Provision isolated synthetic demo environment (30/80/200 rooms).
- `GET /api/v1/commercial/capabilities`: Query product capability truth registry with Phase 15 gate states.
- `POST /api/v1/commercial/solution-fit/evaluate`: Compute architectural fit matrix for prospect requirements.

### 5. CPQ, Proposals & Contracts
- `POST /api/v1/commercial/quotes`: Calculate deterministic CPQ quote with minor units and discount threshold checks.
- `POST /api/v1/commercial/quotes/:id/approve`: Submit or grant Deal Desk discount approval.
- `POST /api/v1/commercial/proposals`: Generate versioned proposal document referencing capability truth.
- `POST /api/v1/commercial/contracts`: Create contract draft from approved quote.
- `POST /api/v1/commercial/contracts/:id/verify-execution`: Verify cryptographic callback and transition to `FULLY_EXECUTED`.

### 6. Activation & Partners
- `POST /api/v1/commercial/handoffs`: Submit closed-won deal to Phase 16 SAGA provisioning.
- `POST /api/v1/commercial/partners/referrals`: Submit referral with attribution evidence and self-referral checks.
- `GET /api/v1/commercial/commissions`: Query commission ledger with cash collection status.
