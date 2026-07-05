# AI Hotel Manager + Operations Suite

This is a very large scope (8 modules + AI brain). I'll deliver it in **4 phased milestones** so each is production-quality rather than shallow. Approve the plan, I build M1 end-to-end, then continue.

## Milestone 1 — Data foundation + Executive Dashboard + AI Manager chat
**Database** (one migration, RLS + GRANTs on every table):
- Extend `rooms` with `price`, `amenities[]`, `images[]`
- `guests` extend: `id_document_url`, `loyalty_tier`, `preferences jsonb`, `is_vip`, `is_blacklisted`
- `payments`, `invoices` (GST-ready)
- `housekeeping_tasks`, `laundry_items`, `lost_and_found`
- `maintenance_tickets`
- `restaurant_orders`
- `complaints`
- `ai_conversations` + `ai_messages` (threaded AI Manager chat, DB persisted)
- `ai_insights` (daily generated, cached)

**Backend server fns**: dashboard aggregator (occupancy %, today's revenue, check-ins/outs, cleaning status, maintenance alerts, restaurant sales, 30-day revenue series, recent activity).

**AI Manager**:
- `/api/chat` streaming route via Lovable AI (`google/gemini-3-flash-preview`) with tools: `getOccupancy`, `getRevenue`, `listComplaints`, `suggestPricing`, `predictOccupancy`, `staffRecommendation`
- `generateDailyInsights` server fn → writes to `ai_insights`
- Chat drawer accessible from every page (floating button) + dedicated `/ai-manager` route

**Executive Dashboard** (`/dashboard` redesign): KPI grid, 30-day revenue line chart (recharts), cleaning status donut, maintenance alerts feed, AI Insights card, recent activity feed. Fully responsive.

## Milestone 2 — Rooms + Reservations + Calendar
- Room management: CRUD, image upload (`room-images` bucket), amenities multi-select, floor/type/status filters, search, bulk status update, room timeline
- Reservation calendar (month grid + room-timeline view), booking form, modify/cancel, walk-in, group booking, OTA sync via manual JSON import (real OTA APIs need paid per-provider credentials)

## Milestone 3 — Guest CRM + Check-in/out + Billing
- Guest profiles: ID upload (`guest-ids` private bucket), visit history, loyalty auto-calc, preferences, VIP/blacklist, notes
- Check-in wizard: verify ID → digital signature (canvas → PNG) → payment → assign room → key code → invoice
- Check-out summary + folio
- Billing: GST invoice PDF (`@react-pdf/renderer`), split payments (UPI/card/cash), refunds, tax/discount

## Milestone 4 — Housekeeping + Restaurant + polish
- Housekeeping dashboard: room grid by status, task assignment, staff workload, laundry log, lost & found, per-room history
- Restaurant orders → dashboard revenue
- Complaint capture → AI analyzer, report generator (PDF export)
- Mobile polish across all modules

## Technical notes
- Every server fn uses `requireSupabaseAuth`; RLS gates by role (`has_min_role`)
- Buckets: `room-images` (public), `guest-ids`/`signatures`/`invoices` (private)
- AI: Lovable AI Gateway, `LOVABLE_API_KEY` already set
- Streaming chat via `/api/chat` + `useChat`
- Charts: `recharts`; PDF: `@react-pdf/renderer`; Signature: `react-signature-canvas`

## Questions before I start M1
1. **OTA sync**: manual JSON import placeholder for now (recommended) or hold M2 until you provide OTA credentials?
2. **Currency / GST**: default **INR + 12% GST** (Indian hotel standard)? Or USD / other?
3. **AI chat placement**: floating button on every page **and** a dedicated `/ai-manager` route (recommended)?
4. **Milestone approach**: OK to ship M1 first, then continue on your go — or force everything into one giant turn (will be shallower)?