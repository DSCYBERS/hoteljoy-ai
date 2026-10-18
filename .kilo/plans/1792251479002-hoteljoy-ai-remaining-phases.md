# HOTELJOY AI - Remaining Implementation Plan

## Current State (as of 2026-10-18)

### Completed Phases

- **Phase 1 (Foundation)**: Auth, hotel onboarding, core PMS data models ✅
- **Phase 2 (CRM & Marketing)**: Guest segments, campaigns, loyalty, communications, OTA import ✅
- **Phase 3 (Operations)**: Housekeeping, maintenance, asset inventory ✅
- **Phase 4 (Revenue Intelligence)**: Revenue dashboard, pricing engine, AI advisor, recommendations ✅
- **Phase 5 (F&B, Events, Spa)**: Restaurant tables, menu, inventory, reservations; Event spaces/bookings; Spa therapists/services/appointments ✅ (staged, needs commit)

### Staged Changes (need commit + push)

- Migration: `supabase/migrations/20261018000001_fb_events_spa_phase5.sql`
- Types: `src/integrations/supabase/types.ts`
- Functions: `src/lib/phase5.functions.ts`
- Routes: `src/routes/_authenticated/fb.tsx`, `events.tsx`, `spa.tsx`
- Nav: `src/components/app-shell.tsx` (added F&B, Events, Spa links)
- Docs: `ARCHITECTURE.md` updated

---

## Remaining Major Work (Priority Order)

### 1. Commit Phase 5 & Push (Immediate)

```bash
git add . && git commit -m "Phase 5: F&B, Events, Spa - restaurant, events, spa modules" && git push
```

---

### 2. Phase 6: Staff & Reporting (Staff scheduling, performance, reports)

**Database Tables Needed:**

- `staff_schedules` (shifts, rosters, time-off)
- `staff_time_attendance` (clock in/out, breaks, overtime)
- `staff_performance` (KPIs, ratings, tips, commissions)
- `staff_training` (certifications, completions, expiry)
- `reports` / `scheduled_reports` (custom report definitions, schedules)

**Routes to Build:**

- `/staff/schedule` - Weekly/monthly shift planner
- `/staff/attendance` - Clock in/out, timesheets
- `/staff/performance` - KPI dashboards, reviews
- `/reports/builder` - Custom report builder UI
- `/reports/scheduled` - Scheduled report management

**Backend Functions:**

- Staff scheduling CRUD + conflict detection
- Time attendance tracking
- Performance calculation
- Report builder engine (SQL-based)
- Scheduled report runner (cron)

---

### 3. Phase 7: Integrations & Compliance

**Database Tables Needed:**

- `integrations` (3rd party configs: accounting, payments, door locks, PMS)
- `webhooks` (outbound subscriptions with events/secrets)
- `api_keys` (access keys with rate limits/scopes)
- `sync_logs` (all integration sync attempts)
- `data_retention_policies`, `gdpr_requests`, `security_events`, `encryption_keys`

**Routes to Build:**

- `/integrations` - Marketplace/configuration
- `/webhooks` - Outbound webhook management
- `/api-keys` - API key management
- `/compliance/gdpr` - Data access/deletion requests
- `/compliance/security` - Security events, audit
- `/admin/integrations` - Admin console for integration approval

---

### 4. Customer OTA (Public Booking Website) - **Critical Missing Piece**

**Pages Needed:**

- `/` - Homepage with destination search
- `/search` - Hotel listing with filters
- `/hotel/:id` - Property detail page
- `/hotel/:id/rooms` - Room types & availability calendar
- `/booking/:id` - Booking flow (guest details, payment)
- `/booking/confirmation/:id` - Confirmation page
- `/my-bookings` - Customer booking management

**Backend:**

- Public availability search (cached + real-time recheck)
- Inventory holds with expiry
- Payment gateway integration (Indian: Razorpay/Cashfree)
- Booking state machine (pending → hold → paid → confirmed)
- Guest notifications (email/SMS/WhatsApp)
- Cancellation/refund workflows

---

### 5. AI Hotel General Manager (Advanced AI Agents)

**Architecture:**

- Central `AIOrchestrator` coordinating specialized agents
- Each agent: observe → analyze → plan → authorize → execute → verify → learn
- Evidence-linked recommendations with approval queue

**Specialized Agents to Implement:**

| Agent                    | Responsibility                                            | Status                           |
| ------------------------ | --------------------------------------------------------- | -------------------------------- |
| Revenue Intelligence     | Pricing, demand forecasting, RevPAR optimization          | Partial (revenue.tsx AI advisor) |
| Reservation Intelligence | Overbooking detection, payment failures, inventory issues | ❌ Missing                       |
| Guest Experience         | Booking enquiries, check-in, requests, escalation         | ❌ Missing                       |
| Hotel Operations         | Housekeeping/maintenance coordination, task assignment    | ❌ Missing                       |
| Finance Intelligence     | Payment reconciliation, commission tracking, payouts      | ❌ Missing                       |
| Channel Intelligence     | OTA sync monitoring, conflict resolution                  | Partial (OTA sync exists)        |

**Database Tables Needed:**

- `ai_agents` (registry: type, config, schedule, status)
- `ai_agent_runs` (execution logs with inputs/outputs/decisions)
- `ai_recommendations` (evidence-linked recommendations)
- `ai_actions` (executed actions with verification results)
- `ai_knowledge_base` (hotel policies, FAQs, SOPs)
- `ai_concierge_conversations/messages` (guest-facing chat)

**Routes:**

- `/ai-manager` (exists - chat interface)
- `/ai-agents` - Agent registry & monitoring
- `/ai-recommendations` - Approval queue
- `/ai-concierge` - Guest-facing chat monitoring

---

### 6. Payment Gateway Integration (Indian Market)

**Requirements:**

- Razorpay or Cashfree integration (test mode first)
- Server-side order creation, signature verification
- Webhook handling (payment captured, failed, refunded)
- Idempotency keys, duplicate webhook protection
- Refund initiation + status tracking
- PCI compliance (no card data on server)

**Database:**

- `payments` (exists)
- `payment_events` (webhook events log)
- `refunds` (refund tracking)
- `payouts` (hotel settlement)

---

### 7. Platform Admin Console

**Routes (admin-only):**

- `/admin/hotels` - Verification, onboarding, status
- `/admin/bookings` - Cross-hotel booking investigation
- `/admin/payments` - Payment investigation, reconciliation
- `/admin/commissions` - Commission calculation, approval
- `/admin/payouts` - Hotel payout approval, tracking
- `/admin/audit` - System audit trails
- `/admin/users` - Platform user management

---

## Technical Debt / Infrastructure

1. **Route tree regeneration** - Auto-regenerates on build (TanStack Router plugin)
2. **Type safety** - All new tables need Supabase types added
3. **Testing** - Unit tests for business logic, integration tests for booking flow
4. **Background jobs** - Durable job queue for OTA sync, AI runs, scheduled reports
5. **Observability** - Structured logging, error monitoring (Sentry), audit trails

---

## Implementation Priority

| Priority | Work Item                                   | Est. Effort |
| -------- | ------------------------------------------- | ----------- |
| P0       | Commit & push Phase 5                       | 15 min      |
| P0       | Phase 6: Staff scheduling + attendance      | Medium      |
| P0       | Phase 6: Report builder + scheduled reports | Medium      |
| P1       | Customer OTA public website                 | Large       |
| P1       | Payment gateway integration (Razorpay)      | Medium      |
| P1       | Booking state machine + holds               | Medium      |
| P2       | Phase 7: Integrations marketplace           | Medium      |
| P2       | Phase 7: GDPR/compliance tools              | Medium      |
| P2       | Admin console                               | Medium      |
| P3       | Advanced AI agents (6 specialized)          | Large       |
| P3       | Closed-loop AI orchestration                | Large       |

---

## Next Immediate Steps

1. **Commit Phase 5** - The staged files are ready; just need to commit and push
2. **Run build + typecheck** to verify Phase 5 doesn't break anything
3. **Start Phase 6** - Staff scheduling module (shifts, rosters, time-off)

---

## Open Questions for User

1. **Payment Gateway**: Razorpay or Cashfree? (Both support Indian market, Razorpay more common)
2. **AI Model**: Continue with Lovable AI Gateway (Gemini) or add OpenAI/Anthropic fallback?
3. **Multi-property**: Is multi-property support needed now or Phase 7?
4. **Customer OTA Domain**: Subdomain (book.hoteljoy.ai) or path (/ota)?
5. **Testing Strategy**: Unit tests (Vitest), E2E (Playwright), or both?

---

## Files to Review for Context

- `src/routes/_authenticated/revenue.tsx` - Revenue intelligence pattern
- `src/routes/_authenticated/ota.connect.tsx` - OTA onboarding wizard pattern
- `src/routes/_authenticated/crm/segments.tsx` - CRUD + dialog pattern
- `src/lib/revenue.functions.ts` - Server function patterns
- `src/components/app-shell.tsx` - Navigation structure
- `ARCHITECTURE.md` - Data model reference

---

_Plan generated by Kilo Plan Agent. Ready for implementation by Code Agent._
