# Phase 8 V4 — Tenant-Scoped API Gateway & Error Standard
## RFC 9457 Problem Details, Quotas, Rate Limiting & Cursor Pagination

### 1. RFC 9457 Standardized Error Format

All error responses from the public developer API strictly follow RFC 9457 (`application/problem+json`):

```json
{
  "type": "https://api.hoteljoy.ai/errors/insufficient_scope",
  "title": "Insufficient Permission Scope",
  "status": 403,
  "detail": "The presented OAuth access token lacks the required 'revenue:summary:read' scope.",
  "instance": "/api/v1/properties/prop_paris_eiffel/revenue-summary",
  "correlation_id": "req_88120_eu",
  "timestamp": "2026-11-18T18:40:00Z"
}
```

### 2. Quota & Rate Limiting Engine

- **Sliding-Window Rate Limiting**: Maximum 120 requests per client per minute by default.
- **Header Feedback**:
  - `X-RateLimit-Limit`: `120`
  - `X-RateLimit-Remaining`: Remaining quota in current window
  - `X-RateLimit-Reset`: Milliseconds until window rollover
- **Excess Traffic**: Returns `HTTP 429 Too Many Requests` with a `Retry-After` header.

### 3. Cursor Pagination Standard

- Endpoints returning collections (e.g. reservations, room types, audit logs) require pagination parameters:
  - `limit`: Integer (1 to 100, default 25).
  - `cursor`: Opaque token representing the last evaluated record ID.
- Offsets and raw unbounded SQL `SELECT *` are prohibited.
