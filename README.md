# AI Hotel OS

AI Hotel OS — an enterprise AI-native hotel management & CRM platform that unifies PMS, CRM, revenue management, OTA channel management, housekeeping, maintenance, F&B, events, spa, accounting, and guest experience into one intelligent platform.

## Features

- **PMS Core**: reservations, rooms, guests, check-in/out, folio, night audit
- **Smart Room QR & Digital Guest Concierge**: per-room cryptographic QR codes (`/r/$qrToken`), stay-verified Wi-Fi reveal & `WIFI:` QR, live in-room dining menu & kitchen queue (`/fnb/menu`), curated nearby places with verified distances (`/settings/concierge`), automatic department service dispatch, multilingual Gemini AI concierge + human takeover inbox (`/concierge/inbox`), and express digital checkout
- **CRM & Marketing** (Phase 2): guest segments, marketing campaigns, loyalty program, communications
- **OTA Channel Manager**: live connectors, manual booking import (JSON/CSV)
- **AI Agents**: revenue manager, OTA manager, concierge, housekeeping, maintenance, marketing, night auditor
- **Multi-property**: cross-property analytics, central reservation, group inventory

## Tech Stack

- TanStack Start (file-based routing)
- TypeScript
- Supabase (database + auth)
- Tailwind CSS + shadcn/ui
- TanStack Router

## Getting Started

```bash
# Install dependencies
bun install

# Run dev server
bun run dev

# Typecheck
bun run typecheck

# Build
bun run build
```

## Structure

- `src/routes/_authenticated/crm/` — CRM & Marketing routes (segments, campaigns, loyalty, communications)
- `src/routes/_authenticated/ota/` — OTA channel management (import bookings)
- `src/lib/crm.functions.ts` — CRM server functions
- `supabase/migrations/20261017000000_crm_marketing_phase2.sql` — CRM schema migration

## Related Docs

- `ARCHITECTURE.md` — full architecture & data model
- `AGENTS.md` — AI coding agent instructions
- `src/routes/README.md` — routing conventions
