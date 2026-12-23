# DSCYBER AI Hotel OS — Database & Migration Integrity Audit

**Migration Directory:** `supabase/migrations/`  
**Total SQL Migration Files:** `65`  
**Databases:** Dual serverless Postgres architecture — Supabase (`reservations`, `guests`, `rooms`, `room_types`, `user_roles`, `payment_gateway_credentials`, `ota_*`, `hotel_setup_drafts`) + Neon (`ai_conversations`, `ai_messages`, `room_qr_codes`, `guest_access_sessions`, `qr_verify_rate_limits`, `pos_*`, `guest_service_requests`, `guest_conversations`, `market_*`, `login_rate_limits`).

---

## 1. Schema & Type Alignment Findings

- **`hotel_setup_drafts` & `hotel_domain_verifications`** (`supabase/migrations/20261119120000_setup_center_runtime_repair.sql`):
  - Both tables exist in SQL migrations with `ENABLE ROW LEVEL SECURITY` and `hotel_setup_drafts_owner_access` / `hotel_domain_verifications_owner_access` owner-scoped policies.
  - However, `src/integrations/supabase/types.ts` was not regenerated after adding this migration, causing 28 TypeScript errors in `src/lib/saas-setup.server.ts`. Resolved safely via typed table accessor `setupDraftsTable()` until `supabase gen types typescript` is refreshed.
- **`reservations` Update vs. Input Schema** (`src/lib/hotel.functions.ts:130-147`):
  - Server validator accepts corporate fields (`booking_type`, `company_id`, etc.) while `baseFields` intentionally writes canonical `reservations` columns. Narrowed object types so `.insert()` and `.update()` compile strictly without `Record<string, any>`.
- **Supabase Client Secret Handling** (`src/integrations/supabase/client.server.ts`, `payments.webhook.tsx`, `chat.ts`):
  - New `sb_secret_...` opaque API keys require deleting `Authorization: Bearer sb_secret_...` headers (`createSupabaseFetch`) and sending `apikey`. Both `/api/payments/webhook` and `/api/chat` lacked support for `SUPABASE_SECRET_KEY` and raw `createSupabaseFetch`, fixed by routing both to `supabaseAdmin`.

---

## 2. RLS Audit Across `supabase/migrations/*.sql`

- **`ENABLE ROW LEVEL SECURITY` statements detected:** `152`
- **Permissive `USING (true)` clauses detected:** `30` lines concentrated in **6 legacy/early migration files**:
  - `20260701161053_812bf33a-daf4-4cf0-af4d-9753276691c9.sql` (lines 90, 105, 116, 153, 170, 189, 211)
  - `20260705030354_cad56f05-dfee-4855-9a3f-13983d7dc6d3.sql` (lines 95, 121, 146, 172, 199)
  - `20260707054806_6fc31ae1-65d0-4281-b8ab-3ce4463be0c6.sql` (lines 26, 51, 109, 126, 138)
  - `20261018000000_operations_phase3.sql` (lines 18, 41, 64, 91)
  - `20261118120000_phase4_hotel_operations.sql` (lines 297–301)
  - `20261118380000_phase15_production_assurance.sql` (lines 355, 358, 361, 367)

> **Action Required:** Inspect live `pg_policies` in staging/production Supabase to confirm whether newer migrations superseded those 30 permissive policies, or apply a targeted additive migration replacing `USING (true)` with authenticated role/property ownership checks. No destructive migration was executed against production.

---

## 3. Stay Lifecycle & Payment Idempotency Integrity

- **Check-out Session Revocation (`src/lib/hotel.functions.ts:151-160`):** Setting a reservation to `checked_out`, `cancelled`, or `no_show` revokes active `public.guest_access_sessions` rows for that reservation in Neon so the next guest scanning the physical room QR cannot inherit the prior session.
- **Payment Webhook Idempotency (`src/lib/payment.functions.ts:69-115`):** `recordPaymentEventInternal` checks `payment_events.idempotency_key` (`webhook:<gatewayEventId>`) before inserting and only invokes `processPaymentEventInternal` when `!recorded.idempotent`.
- **Smart Room QR Schema (`supabase/migrations/20261208000000_smart_room_qr_concierge.sql`):** Verified tables for `properties`, `room_qr_codes`, `room_qr_scan_logs`, `qr_verify_rate_limits`, `guest_access_sessions`, `property_wifi_profiles`, `property_facilities`, `nearby_attractions`, `pos_outlets`, `pos_menu_categories`, `pos_menu_items`, `pos_orders`, `pos_order_lines`, `kitchen_tickets`, `guest_service_requests`, `guest_conversations`, `guest_messages`, `property_knowledge_base`, `guest_checkout_requests`, and `guest_stay_reviews`.
