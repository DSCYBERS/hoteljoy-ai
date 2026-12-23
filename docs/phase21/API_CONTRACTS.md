# Phase 21: Global Hospitality Investment Intelligence — API Contracts & Schema Definitions

### 1. Server Functions & REST Endpoints
Conforming to TanStack Start `createServerFn` and OpenAPI conventions:

```typescript
// 1. Opportunities & Deals
GET    /api/v1/strategy/opportunities
POST   /api/v1/strategy/opportunities
GET    /api/v1/strategy/deals/:id
POST   /api/v1/strategy/deals

// 2. Data Room & Documents
GET    /api/v1/strategy/deals/:id/documents
POST   /api/v1/strategy/deals/:id/documents
POST   /api/v1/strategy/deals/:id/nda/verify

// 3. Due Diligence
GET    /api/v1/strategy/deals/:id/checklist
POST   /api/v1/strategy/deals/:id/findings

// 4. Financial Underwriting & Models
POST   /api/v1/strategy/models
POST   /api/v1/strategy/models/:id/calculate
GET    /api/v1/strategy/models/:id/results

// 5. Scenarios & Sensitivity
POST   /api/v1/strategy/scenarios/run
POST   /api/v1/strategy/sensitivities/matrix

// 6. Portfolio Capital Allocation
POST   /api/v1/strategy/capital/optimize

// 7. Investment Committee & Approvals
POST   /api/v1/strategy/deals/:id/submit
POST   /api/v1/strategy/deals/:id/approve
GET    /api/v1/strategy/deals/:id/approvals

// 8. AI Council & Asset Performance
POST   /api/v1/strategy/ai/analyses
GET    /api/v1/strategy/deals/:id/asset-performance
```

Every endpoint validates authentication, deal permissions, tenant isolation, and Zod input schemas.
