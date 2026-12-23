# AI Hotel OS frontend repository audit

## Scope

Audit captured 18 November 2026 from the current working tree. The repository is a TanStack Start + Vite React 19 application, not a Next.js App Router application. The blueprint's architecture is therefore adapted to the existing route and server-function contracts instead of introducing a second frontend.

## Existing foundation

- Routing uses TanStack Router file routes under `src/routes` with an authenticated `_authenticated` route group.
- SSR and server functions use TanStack Start and Nitro. The production build targets Cloudflare module output.
- Authentication uses Supabase. `src/integrations/supabase/auth-middleware.ts` protects server functions and `_authenticated/route.tsx` protects the application shell.
- Data fetching uses TanStack Query with server functions from `src/lib/*.functions.ts`.
- UI primitives are local Radix-based components under `src/components/ui` with Tailwind CSS v4 tokens in `src/styles.css`.
- The authenticated shell already provides responsive navigation, role-filtered links, notifications, an AI assistant entry point, and sign-out.
- Supabase Realtime refreshes OTA control-center queries when channel tables change.

## Core vertical slice status

| Capability | Route | Data source | Current status |
| --- | --- | --- | --- |
| Executive dashboard | `/dashboard` | `getExecutiveDashboard` | API connected, auth protected |
| Reservations | `/reservations` | `listReservations`, `upsertReservation` | API connected, create/edit workflow |
| Front desk / rooms | `/rooms` | `listRooms`, `upsertRoom` | API connected |
| OTA control center | `/ota` | `src/lib/ota.functions.ts` | API connected, retry and sync actions |
| OTA connection wizard | `/ota/connect` | OTA connection server functions | API connected |

## Verification

`npm run build` passes. The build reports existing bundle-size warnings and a `fontkit` browser import warning from the PDF dependency. These are recorded as performance follow-ups rather than hidden.

## Follow-up work

- Add property-context selection and include the selected property in every query key.
- Add route-level loading and error boundaries for the authenticated workspaces.
- Add browser E2E coverage for the reservation-to-check-in and OTA sync-error journeys.
- Split the largest existing browser chunks, especially the 3D hero and PDF/XLSX dependencies.
