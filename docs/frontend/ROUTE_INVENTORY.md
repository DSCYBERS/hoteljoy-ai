# AI Hotel OS route inventory

The current application preserves working TanStack Router URLs. The blueprint's desired catalog is mapped onto these existing paths to avoid duplicate route groups.

## Public and guest surfaces

- `/` public product landing page
- `/auth` authentication
- `/book` direct booking flow
- `/guest`, `/guest/v2` guest experiences

## Authenticated hotel operations

- `/dashboard` executive overview
- `/reservations` reservations
- `/rooms` rooms and inventory
- `/guests`, `/guests/$id` guest records
- `/housekeeping` housekeeping
- `/maintenance` maintenance
- `/dashboard/operations` operations command
- `/dashboard/revenue`, `/dashboard/revenue/forecasting`, `/dashboard/revenue/simulator`, `/dashboard/revenue/approvals`
- `/dashboard/finance`, `/dashboard/finance-v2`
- `/dashboard/workforce`
- `/reports`, `/audit-logs`, `/settings`, `/settings/gst`

## Distribution and enterprise surfaces

- `/ota`, `/ota/connect`, `/ota/inventory`, `/ota/rates`, `/ota/analytics`, `/ota/import`, `/ota/marketplace`
- `/corporate/companies`, `/corporate/companies/$id`
- `/platform/*`, `/developers/portal`, `/ai/studio`, `/assets`, `/market`

## API routes

- `/api/chat`
- `/api/payments/webhook`
- `/api/public/hooks/ota-booking`
- `/api/public/hooks/ota-sync`
- `/api/public/ical/$roomTypeId`
- `/api/public/mock/channex/*`

## Route readiness rule

Routes are only marked production-ready after the server function, authorization, mutation outcome, loading state, error state, and browser workflow have been verified. Existing advanced routes remain available, but their backend readiness must be reported per capability.
