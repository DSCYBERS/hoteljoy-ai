# AI Hotel OS — Enterprise AI-Native Hotel Management & CRM

## Vision

A single, AI-first operating system for hotels of any size — from boutique properties to enterprise chains — that unifies PMS, CRM, revenue management, OTA channel management, housekeeping, maintenance, F&B, events, spa, accounting, and guest experience into one intelligent platform. Every module is powered by autonomous AI agents that proactively optimize revenue, operations, and guest satisfaction.

## Core Architecture

```
┌─────────────────────────────────────────────────────────────────┐
│                     AI Hotel OS Platform                        │
├─────────────────┬─────────────────┬─────────────────────────────┤
│  GUEST EXPERIENCE│   STAFF OPS    │      REVENUE & DISTRIBUTION │
│  • AI Concierge  │  • Housekeeping│  • AI Revenue Manager       │
│  • Guest 360 CRM │  • Maintenance │  • Dynamic Pricing Engine   │
│  • Mobile Check-in│ • Scheduling  │  • OTA Channel Manager      │
│  • Upsell Engine │  • Task Mgmt   │  • Rate Parity Monitor      │
└─────────────────┴─────────────────┴─────────────────────────────┘
├─────────────────┬─────────────────┬─────────────────────────────┤
│   MARKETING     │   ACCOUNTING    │      AI INTELLIGENCE LAYER  │
│  • Segmentation │  • Invoicing    │  • Autonomous Agents        │
│  • Campaigns    │  • GST/Tax      │  • Demand Forecasting ML    │
│  • Loyalty      │  • Folio/Billing│  • Anomaly Detection        │
│  • WhatsApp/SMS │  • Reports      │  • Natural Language Ops     │
└─────────────────┴─────────────────┴─────────────────────────────┘
│  PROPERTY MANAGEMENT SYSTEM (PMS) CORE                          │
│  • Reservations • Rooms • Guests • Check-in/out • Folio • Night Audit │
└─────────────────────────────────────────────────────────────────┘
└──────────────────────── MULTI-PROPERTY / CHAIN LAYER ───────────┘
│  • Cross-property analytics • Central reservation • Group inventory │
└─────────────────────────────────────────────────────────────────┘
```

## AI Agent Architecture

### Autonomous Agents

| Agent | Responsibility | Trigger | Actions |
|-------|---------------|---------|---------|
| **AI Revenue Manager** | Dynamic pricing, demand forecasting, rate optimization | Every 6h + on demand | Recommend/adjust rates, publish to OTAs, alert GM |
| **AI OTA Manager** | Channel health, sync monitoring, overbooking resolution | Real-time | Retry failed syncs, resolve conflicts, adjust allocations |
| **AI Concierge** | Guest messaging, upselling, service requests | 24/7 chat | Answer FAQs, book restaurant/spa, upsell upgrades, handle complaints |
| **AI Housekeeping** | Room status optimization, cleaning schedules | Check-out events | Assign rooms to staff, prioritize VIPs, track linen inventory |
| **AI Maintenance** | Ticket triage, vendor dispatch, preventive maintenance | Sensor/time triggers | Create tickets, assign technicians, schedule preventive work |
| **AI Marketing** | Guest segmentation, campaign optimization | Weekly + on trigger | Send personalized offers, win-back campaigns, loyalty nudges |
| **AI Night Auditor** | End-of-day closing, reconciliation, reports | Daily 2 AM | Close day, reconcile payments, generate reports, alert anomalies |

### AI Intelligence Layer

- **Demand Forecasting ML**: 30/60/90-day occupancy and revenue forecasts using historical data, events, seasonality, market trends
- **Anomaly Detection**: Unusual booking patterns, revenue drops, OTA sync failures, price parity violations
- **Sentiment Analysis**: Guest reviews, complaints, NPS scoring
- **Natural Language Interface**: "What's my occupancy next weekend?" → AI queries DB and answers

## Data Model Extensions (New Tables)

### Multi-property
- `properties` — hotel chain properties (id, name, address, city, country, currency, timezone, brand, logo, settings)
- `property_users` — user-property assignments with roles per property
- `property_switcher` — active property context per session

### Advanced CRM
- `guest_segments` — dynamic segments (VIP, business, leisure, wedding, corporate, at-risk, loyal)
- `guest_segment_memberships` — guest → segment assignments (calculated by AI)
- `marketing_campaigns` — email/SMS/WhatsApp campaigns with templates, schedules, A/B tests
- `campaign_recipients` — campaign → guest targeting with delivery status
- `campaign_metrics` — open/click/conversion rates per campaign
- `loyalty_program` — tier rules, points earning, redemption catalog
- `loyalty_transactions` — points earn/burn history
- `guest_preferences` — detailed preferences (room, floor, pillow, dietary, allergies, etc.)
- `guest_communications` — all guest touchpoints (email, SMS, WhatsApp, call, in-person)

### AI Agents & Automation
- `ai_agents` — agent registry (type, name, status, config, schedule)
- `ai_agent_runs` — agent execution logs with inputs/outputs/decisions
- `ai_recommendations` — AI-generated recommendations (revenue, OTA, marketing) with accept/reject
- `ai_actions` — actions taken by agents (rate changes, messages sent, tickets created)
- `ai_knowledge_base` — hotel policies, FAQs, SOPs for AI concierge
- `ai_concierge_conversations` — guest AI chat sessions
- `ai_concierge_messages` — messages in AI concierge chats

### Housekeeping & Maintenance
- `housekeeping_tasks` — room cleaning assignments with status, priority, assignee
- `housekeeping_checklists` — standardized cleaning checklists per room type
- `maintenance_tickets` — extended with categories, priorities, vendors, SLAs
- `maintenance_work_orders` — vendor POs, invoices, warranty tracking
- `preventive_maintenance` — scheduled recurring maintenance (HVAC, elevators, fire safety)
- `asset_inventory` — hotel assets (AC, TV, minibar, furniture) with warranty/location

### F&B / Restaurant
- `restaurant_tables` — table layout, capacity, location
- `restaurant_reservations` — F&B reservations linked to guest profiles
- `menu_items` — F&B menu with categories, prices, dietary tags
- `restaurant_orders` — orders from rooms/restaurant with KOT (kitchen order ticket)
- `restaurant_inventory` — stock levels, par levels, auto-reorder
- `restaurant_recipes` — recipe costing, ingredient mapping

### Events & Banquets
- `events` — banquet/conference/wedding events
- `event_spaces` — function rooms, capacity, equipment, pricing
- `event_bookings` — event contracts, deposits, menus, AV requirements
- `event_guests` — event guest lists with RSVPs

### Spa & Wellness
- `spa_services` — treatments, therapists, duration, price
- `spa_appointments` — bookings linked to guest rooms
- `spa_therapists` — staff schedules, specializations

### Staff & Workforce
- `staff_schedules` — shift planning, rosters, time-off requests
- `staff_time_attendance` — clock in/out, breaks, overtime
- `staff_performance` — KPIs, ratings, tips, commissions
- `staff_training` — certifications, completions, expiry dates

### Integrations & API
- `integrations` — third-party integrations (accounting, payment gateways, door locks, PMS)
- `webhooks` — outbound webhook subscriptions with event types and secrets
- `api_keys` — API access keys with rate limits and scopes
- `sync_logs` — all integration sync attempts with status and errors

### Compliance & Security
- `data_retention_policies` — per-data-type retention rules
- `gdpr_requests` — data access/deletion/portability requests
- `security_events` — login failures, permission denials, suspicious activity
- `encryption_keys` — key management for field-level encryption
- `audit_logs` — extended with risk scoring, diff before/after, user session info

## New Routes

### Core Operations
- `/_authenticated/multi-property` — Property switcher & group dashboard
- `/_authenticated/properties` — Manage hotel properties (chain view)
- `/_authenticated/ai-agents` — AI agent control center
- `/_authenticated/ai-concierge` — Guest AI chat monitoring & takeover

### Advanced CRM
- `/_authenticated/crm/segments` — Guest segment builder & AI segmentation
- `/_authenticated/crm/campaigns` — Marketing campaign manager
- `/_authenticated/crm/loyalty` — Loyalty program management
- `/_authenticated/crm/communications` — Guest communication history

### Revenue & AI
- `/_authenticated/revenue/forecast` — ML demand forecasting
- `/_authenticated/revenue/pricing-rules` — Advanced pricing rule engine
- `/_authenticated/revenue/ai-recommendations` — AI pricing recommendations queue

### Housekeeping & Maintenance
- `/_authenticated/housekeeping` — Room status board & task assignments
- `/_authenticated/maintenance` — Maintenance tickets & work orders
- `/_authenticated/assets` — Asset inventory & preventive maintenance

### F&B & Events
- `/_authenticated/restaurant` — Restaurant POS & table management
- `/_authenticated/restaurant/inventory` — F&B inventory & purchasing
- `/_authenticated/events` — Event & banquet management
- `/_authenticated/spa` — Spa appointments & therapist management

### Staff & Workforce
- `/_authenticated/staff/schedules` — Shift scheduling & rosters
- `/_authenticated/staff/performance` — Performance tracking & incentives

### Reporting & BI
- `/_authenticated/reports/builder` — Custom report builder
- `/_authenticated/reports/scheduled` — Scheduled & automated reports
- `/_authenticated/reports/kpi-scorecards` — Role-based KPI dashboards
- `/_authenticated/analytics` — Cross-property analytics (multi-property)

### Integrations & Settings
- `/_authenticated/integrations` — Integration marketplace & webhooks
- `/_authenticated/settings/compliance` — GDPR, data retention, security
- `/_authenticated/settings/branding` — White-label branding per property

## Implementation Strategy

### Phase 1: Foundation (Week 1-2)
- Multi-property support (properties table, property switcher)
- Advanced AI agent framework (agent registry, runs, recommendations)
- AI Concierge for guests (chat interface, knowledge base)
- Enhanced audit logging with risk scoring

### Phase 2: CRM & Marketing (Week 3-4)
- Guest segmentation engine (AI-driven dynamic segments)
- Marketing campaigns (email/SMS/WhatsApp)
- Loyalty program (points, tiers, redemption)
- Guest communication history

### Phase 3: Operations (Week 5-6) — IMPLEMENTED
- Housekeeping management (task board, assignments, checklists) — `/housekeeping`
- Maintenance management (tickets, vendors, SLAs, preventive) — `/maintenance`
- Asset inventory — `/assets`
- DB tables: `housekeeping_checklists`, `maintenance_work_orders`, `preventive_maintenance`, `asset_inventory` (migration `20261018000000_operations_phase3.sql`); `housekeeping_tasks` and `maintenance_tickets` already existed.

### Phase 4: Revenue Intelligence (Week 7-8)
- ML demand forecasting
- Advanced dynamic pricing rules
- AI revenue recommendations queue
- Rate parity enhancement

### Phase 5: F&B, Events, Spa (Week 9-10)
- Restaurant POS & table management
- F&B inventory
- Event & banquet management
- Spa appointments

### Phase 6: Staff & Reporting (Week 11-12)
- Staff scheduling & time attendance
- Performance management
- Custom report builder
- Scheduled reports & KPI scorecards

### Phase 7: Integrations & Compliance (Week 13-14)
- Integration marketplace
- Webhooks & API
- GDPR compliance tools
- SOC2 audit readiness
- White-label branding

## Success Metrics

- **Revenue**: 15-25% increase through dynamic pricing & upselling
- **Occupancy**: 5-10% improvement through AI demand forecasting
- **OTA dependency**: 20-30% reduction through direct booking incentives
- **Staff efficiency**: 30-40% reduction in administrative tasks
- **Guest satisfaction**: 15% increase in NPS through AI concierge
- **Response time**: <2 seconds for all AI agent responses

## Technology Stack

- **Frontend**: React 19, TanStack Start, TanStack Router, Tailwind CSS v4, shadcn/ui
- **Backend**: TanStack Start server functions, Supabase (PostgreSQL + Realtime + Storage)
- **AI**: Lovable AI Gateway (Gemini, GPT-5), AI SDK, streaming responses
- **Charts**: recharts
- **PDF**: @react-pdf/renderer, xlsx
- **Forms**: react-hook-form, zod
- **State**: TanStack Query, React Query
