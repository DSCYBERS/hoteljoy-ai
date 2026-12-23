# Phase 8 — Public API Catalog & OpenAPI Specification
## Versioned Endpoints, Tenant Scopes, Rate Limits & Error Contracts

### 1. Endpoint Overview

All developer endpoints are mounted under `/api/v1/` and require valid Bearer token authentication with explicit OAuth scopes.

#### Platform & Marketplace
- `GET /platform/global/overview`: Returns multi-region summary and fleet health.
- `GET /platform/regions`: Returns supported cloud hosting regions and residency policies.
- `GET /marketplace/apps`: Lists approved public applications.
- `GET /marketplace/apps/:id`: Returns application details, pricing, and required scopes.
- `POST /marketplace/apps/:id/install`: Installs application for an organization/property set.
- `POST /installations/:id/revoke`: Immediately revokes application installation and tokens.

#### Developer Platform
- `POST /developer/apps`: Registers a new developer application.
- `GET /developer/apps`: Lists applications owned by developer organization.
- `POST /developer/apps/:id/submit`: Submits application for technical security review.
- `POST /developer/apps/:id/credentials/rotate`: Rotates client secret and webhook signing keys.

#### OAuth 2.0 Authorization Server
- `GET /oauth/authorize`: Initiates consent flow with PKCE challenge.
- `POST /oauth/token`: Exchanges authorization code or refresh token for access token.
- `POST /oauth/revoke`: Revokes access or refresh token.

#### Webhooks
- `GET /developer/apps/:id/webhooks`: Lists webhook subscriptions.
- `POST /developer/apps/:id/webhooks`: Creates a signed webhook subscription.
- `GET /developer/webhook-deliveries`: Retrieves delivery logs and failure diagnoses.

#### Partner Certification
- `POST /partner-certifications`: Initiates certification review.
- `GET /partner-certifications/:id`: Checks certification progress and contract test results.
- `POST /partner-certifications/:id/submit`: Submits evidence for final approval.

### 2. Standardized Error Response Format

```json
{
  "error": "insufficient_scope",
  "error_description": "The access token provided does not have scope 'revenue:summary:read'.",
  "correlation_id": "req_88120_eu",
  "timestamp": "2026-11-18T18:40:00Z"
}
```
