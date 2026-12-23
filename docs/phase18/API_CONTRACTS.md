# Phase 18: Marketplace API Contracts & Schemas
## Endpoints, Request/Response DTOs & Validation Schemas

### 1. Developer & Publisher APIs
- `POST /api/v1/marketplace/publishers`: Register developer organization.
- `GET /api/v1/marketplace/publishers/:id`: Query publisher verification state and agreements.
- `POST /api/v1/marketplace/apps`: Create application definition.
- `POST /api/v1/marketplace/apps/:id/manifest`: Submit or update versioned manifest.
- `POST /api/v1/marketplace/apps/:id/submit`: Submit version for technical & security review.

### 2. Catalog & Discovery APIs
- `GET /api/v1/marketplace/catalog`: Browse reviewed apps with category and region filtering.
- `GET /api/v1/marketplace/catalog/:appId`: Query app listing, permissions summary, and reviews.
- `POST /api/v1/marketplace/compatibility/evaluate`: Compute hotel compatibility matrix.

### 3. Installation & Consent APIs
- `POST /api/v1/marketplace/installations`: Request installation for specific tenant and properties.
- `POST /api/v1/marketplace/installations/:id/consent`: Record authorized hotel admin approval.
- `POST /api/v1/marketplace/installations/:id/oauth-exchange`: Exchange authorization code for scoped token.
- `POST /api/v1/marketplace/installations/:id/uninstall`: Revoke grants, delete webhooks, and remove app.

### 4. Commerce & Settlements APIs
- `GET /api/v1/marketplace/plans`: Query pricing tiers for an application.
- `POST /api/v1/marketplace/subscriptions`: Subscribe to paid application plan.
- `GET /api/v1/marketplace/settlements`: Query developer revenue share ledger and payout status.
- `POST /api/v1/marketplace/settlements/:batchId/approve`: Dual-key Finance approval for disbursements.
