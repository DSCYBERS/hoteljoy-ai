-- AI Hotel OS schema — part 6 of 7
-- Paste this file into the Supabase SQL Editor and Run. Run parts in order.
set statement_timeout = '900s';

-- ==================== migrations/20260908035713_8574395f-0533-49b2-861b-9ec083df65e4.sql ====================
INSERT INTO public.ota_providers (slug, name, category, logo_text, website, description, integration_guide,
  auth_method, capabilities, rate_limit_per_min, requires_certification, self_service,
  default_commission_pct, is_live, sort_order)
VALUES ('channel-manager', 'Channel Manager (live sync)', 'ota', 'CM', 'https://channex.io',
  'One live connection that distributes your rates and availability to every OTA wired up in your channel manager (Booking.com, Expedia, Agoda, MakeMyTrip and more) and pulls their bookings back into AI Hotel OS.',
  E'1. In your channel manager, create a user API key with property, room type, rate plan, availability, restriction and booking access.\n2. Enter the API base URL (e.g. https://staging.channex.io/api/v1) and that API key here.\n3. Validate, pick your property, then map each room type and rate plan.\n4. Run the test sync. Availability and rate publishing then go out live to every connected OTA.\n\nNo credentials yet? Point the API URL at this app''s built-in test service at /api/public/mock/channex and use the API key "mock-key" to walk the full flow first.',
  'api_key', '{"pull_reservations":true,"push_inventory":true,"push_rates":true,"push_restrictions":true,"cancellations":true,"modifications":true,"content":false}'::jsonb,
  120, false, true, 15, true, 5)
ON CONFLICT (slug) DO UPDATE SET
  name = EXCLUDED.name, category = EXCLUDED.category, logo_text = EXCLUDED.logo_text,
  website = EXCLUDED.website, description = EXCLUDED.description, integration_guide = EXCLUDED.integration_guide,
  auth_method = EXCLUDED.auth_method, capabilities = EXCLUDED.capabilities,
  rate_limit_per_min = EXCLUDED.rate_limit_per_min, requires_certification = EXCLUDED.requires_certification,
  self_service = EXCLUDED.self_service, default_commission_pct = EXCLUDED.default_commission_pct,
  is_live = EXCLUDED.is_live, sort_order = EXCLUDED.sort_order;

-- ==================== migrations/20261017000000_crm_marketing_phase2.sql ====================
-- ============ CRM & MARKETING (Phase 2) ============

-- Guest segments (dynamic, AI-driven)
CREATE TABLE public.guest_segments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  slug TEXT UNIQUE NOT NULL,
  description TEXT,
  category TEXT NOT NULL DEFAULT 'dynamic' CHECK (category IN ('vip','business','leisure','wedding','corporate','at-risk','loyal','dynamic')),
  rules JSONB NOT NULL DEFAULT '{}'::jsonb, -- segment membership rules evaluated by AI
  is_ai_driven BOOLEAN NOT NULL DEFAULT true,
  member_count INTEGER NOT NULL DEFAULT 0,
  created_by UUID REFERENCES auth.users(id),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

GRANT SELECT, INSERT, UPDATE, DELETE ON public.guest_segments TO authenticated;

GRANT ALL ON public.guest_segments TO service_role;

ALTER TABLE public.guest_segments ENABLE ROW LEVEL SECURITY;

CREATE POLICY guest_segments_read ON public.guest_segments FOR SELECT TO authenticated
  USING (public.has_min_role(auth.uid(), 'receptionist'::public.app_role));

CREATE POLICY guest_segments_write ON public.guest_segments FOR ALL TO authenticated
  USING (public.has_min_role(auth.uid(), 'general_manager'::public.app_role))
  WITH CHECK (public.has_min_role(auth.uid(), 'general_manager'::public.app_role));

CREATE TRIGGER guest_segments_set_updated_at
  BEFORE UPDATE ON public.guest_segments FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- Guest -> segment assignments (calculated by AI)
CREATE TABLE public.guest_segment_memberships (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  segment_id UUID NOT NULL REFERENCES public.guest_segments(id) ON DELETE CASCADE,
  guest_id UUID NOT NULL REFERENCES public.guests(id) ON DELETE CASCADE,
  confidence INTEGER NOT NULL DEFAULT 100 CHECK (confidence BETWEEN 0 AND 100),
  assigned_by TEXT NOT NULL DEFAULT 'ai', -- 'ai' or 'manual'
  assigned_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE(segment_id, guest_id)
);

GRANT SELECT, INSERT, UPDATE, DELETE ON public.guest_segment_memberships TO authenticated;

GRANT ALL ON public.guest_segment_memberships TO service_role;

ALTER TABLE public.guest_segment_memberships ENABLE ROW LEVEL SECURITY;

CREATE POLICY guest_segment_memberships_read ON public.guest_segment_memberships FOR SELECT TO authenticated
  USING (public.has_min_role(auth.uid(), 'receptionist'::public.app_role));

CREATE POLICY guest_segment_memberships_write ON public.guest_segment_memberships FOR ALL TO authenticated
  USING (public.has_min_role(auth.uid(), 'general_manager'::public.app_role))
  WITH CHECK (public.has_min_role(auth.uid(), 'general_manager'::public.app_role));

CREATE INDEX idx_guest_segment_memberships_guest ON public.guest_segment_memberships(guest_id);

CREATE INDEX idx_guest_segment_memberships_segment ON public.guest_segment_memberships(segment_id);

-- Marketing campaigns (email/SMS/WhatsApp)
CREATE TABLE public.marketing_campaigns (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  slug TEXT UNIQUE NOT NULL,
  description TEXT,
  channel TEXT NOT NULL DEFAULT 'email' CHECK (channel IN ('email','sms','whatsapp')),
  status TEXT NOT NULL DEFAULT 'draft' CHECK (status IN ('draft','scheduled','sending','sent','paused','archived')),
  segment_ids UUID[] NOT NULL DEFAULT '{}'::uuid[],
  template TEXT,
  subject TEXT,
  body TEXT,
  send_at TIMESTAMPTZ,
  created_by UUID REFERENCES auth.users(id),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

GRANT SELECT, INSERT, UPDATE, DELETE ON public.marketing_campaigns TO authenticated;

GRANT ALL ON public.marketing_campaigns TO service_role;

ALTER TABLE public.marketing_campaigns ENABLE ROW LEVEL SECURITY;

CREATE POLICY marketing_campaigns_read ON public.marketing_campaigns FOR SELECT TO authenticated
  USING (public.has_min_role(auth.uid(), 'receptionist'::public.app_role));

CREATE POLICY marketing_campaigns_write ON public.marketing_campaigns FOR ALL TO authenticated
  USING (public.has_min_role(auth.uid(), 'general_manager'::public.app_role))
  WITH CHECK (public.has_min_role(auth.uid(), 'general_manager'::public.app_role));

CREATE TRIGGER marketing_campaigns_set_updated_at
  BEFORE UPDATE ON public.marketing_campaigns FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- Campaign recipients (targeting + delivery status)
CREATE TABLE public.campaign_recipients (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  campaign_id UUID NOT NULL REFERENCES public.marketing_campaigns(id) ON DELETE CASCADE,
  guest_id UUID NOT NULL REFERENCES public.guests(id) ON DELETE CASCADE,
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending','sent','delivered','opened','clicked','bounced','failed')),
  sent_at TIMESTAMPTZ,
  opened_at TIMESTAMPTZ,
  clicked_at TIMESTAMPTZ,
  external_message_id TEXT,
  UNIQUE(campaign_id, guest_id)
);

GRANT SELECT, INSERT, UPDATE, DELETE ON public.campaign_recipients TO authenticated;

GRANT ALL ON public.campaign_recipients TO service_role;

ALTER TABLE public.campaign_recipients ENABLE ROW LEVEL SECURITY;

CREATE POLICY campaign_recipients_read ON public.campaign_recipients FOR SELECT TO authenticated
  USING (public.has_min_role(auth.uid(), 'receptionist'::public.app_role));

CREATE POLICY campaign_recipients_write ON public.campaign_recipients FOR ALL TO authenticated
  USING (public.has_min_role(auth.uid(), 'general_manager'::public.app_role))
  WITH CHECK (public.has_min_role(auth.uid(), 'general_manager'::public.app_role));

CREATE INDEX idx_campaign_recipients_campaign ON public.campaign_recipients(campaign_id);

CREATE INDEX idx_campaign_recipients_guest ON public.campaign_recipients(guest_id);

CREATE INDEX idx_campaign_recipients_status ON public.campaign_recipients(status);

-- Campaign metrics (aggregated open/click/conversion)
CREATE TABLE public.campaign_metrics (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  campaign_id UUID NOT NULL REFERENCES public.marketing_campaigns(id) ON DELETE CASCADE,
  date DATE NOT NULL DEFAULT CURRENT_DATE,
  sent INTEGER NOT NULL DEFAULT 0,
  delivered INTEGER NOT NULL DEFAULT 0,
  opened INTEGER NOT NULL DEFAULT 0,
  clicked INTEGER NOT NULL DEFAULT 0,
  converted INTEGER NOT NULL DEFAULT 0,
  revenue NUMERIC(12,2) NOT NULL DEFAULT 0,
  UNIQUE(campaign_id, date)
);

GRANT SELECT, INSERT, UPDATE, DELETE ON public.campaign_metrics TO authenticated;

GRANT ALL ON public.campaign_metrics TO service_role;

ALTER TABLE public.campaign_metrics ENABLE ROW LEVEL SECURITY;

CREATE POLICY campaign_metrics_read ON public.campaign_metrics FOR SELECT TO authenticated
  USING (public.has_min_role(auth.uid(), 'receptionist'::public.app_role));

CREATE POLICY campaign_metrics_write ON public.campaign_metrics FOR ALL TO authenticated
  USING (public.has_min_role(auth.uid(), 'general_manager'::public.app_role))
  WITH CHECK (public.has_min_role(auth.uid(), 'general_manager'::public.app_role));

CREATE INDEX idx_campaign_metrics_campaign ON public.campaign_metrics(campaign_id);

-- Loyalty program tier rules
CREATE TABLE public.loyalty_program (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tier_name TEXT NOT NULL,
  tier_level INTEGER NOT NULL UNIQUE,
  min_points INTEGER NOT NULL DEFAULT 0,
  benefits JSONB NOT NULL DEFAULT '[]'::jsonb,
  perks TEXT[],
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

GRANT SELECT, INSERT, UPDATE, DELETE ON public.loyalty_program TO authenticated;

GRANT ALL ON public.loyalty_program TO service_role;

ALTER TABLE public.loyalty_program ENABLE ROW LEVEL SECURITY;

CREATE POLICY loyalty_program_read ON public.loyalty_program FOR SELECT TO authenticated
  USING (public.has_min_role(auth.uid(), 'receptionist'::public.app_role));

CREATE POLICY loyalty_program_write ON public.loyalty_program FOR ALL TO authenticated
  USING (public.has_min_role(auth.uid(), 'general_manager'::public.app_role))
  WITH CHECK (public.has_min_role(auth.uid(), 'general_manager'::public.app_role));

CREATE TRIGGER loyalty_program_set_updated_at
  BEFORE UPDATE ON public.loyalty_program FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- Loyalty transactions (points earn/burn history)
CREATE TABLE public.loyalty_transactions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  guest_id UUID NOT NULL REFERENCES public.guests(id) ON DELETE CASCADE,
  type TEXT NOT NULL DEFAULT 'earn' CHECK (type IN ('earn','burn','adjust','expire')),
  points INTEGER NOT NULL DEFAULT 0,
  balance_after INTEGER NOT NULL DEFAULT 0,
  reason TEXT,
  reference_type TEXT,
  reference_id UUID,
  created_by UUID REFERENCES auth.users(id),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

GRANT SELECT, INSERT, UPDATE, DELETE ON public.loyalty_transactions TO authenticated;

GRANT ALL ON public.loyalty_transactions TO service_role;

ALTER TABLE public.loyalty_transactions ENABLE ROW LEVEL SECURITY;

CREATE POLICY loyalty_transactions_read ON public.loyalty_transactions FOR SELECT TO authenticated
  USING (public.has_min_role(auth.uid(), 'receptionist'::public.app_role));

CREATE POLICY loyalty_transactions_write ON public.loyalty_transactions FOR ALL TO authenticated
  USING (public.has_min_role(auth.uid(), 'general_manager'::public.app_role))
  WITH CHECK (public.has_min_role(auth.uid(), 'general_manager'::public.app_role));

CREATE INDEX idx_loyalty_transactions_guest ON public.loyalty_transactions(guest_id);

CREATE INDEX idx_loyalty_transactions_created ON public.loyalty_transactions(created_at DESC);

-- Guest preferences (detailed, structured)
CREATE TABLE public.guest_preferences (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  guest_id UUID NOT NULL UNIQUE REFERENCES public.guests(id) ON DELETE CASCADE,
  room_type TEXT,
  floor INTEGER,
  pillow TEXT,
  dietary TEXT[],
  allergies TEXT[],
  language TEXT,
  newspaper BOOLEAN DEFAULT false,
  wake_up_call TIME,
  minibar_pref TEXT[],
  notes TEXT,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

GRANT SELECT, INSERT, UPDATE, DELETE ON public.guest_preferences TO authenticated;

GRANT ALL ON public.guest_preferences TO service_role;

ALTER TABLE public.guest_preferences ENABLE ROW LEVEL SECURITY;

CREATE POLICY guest_preferences_read ON public.guest_preferences FOR SELECT TO authenticated
  USING (public.has_min_role(auth.uid(), 'receptionist'::public.app_role));

CREATE POLICY guest_preferences_write ON public.guest_preferences FOR ALL TO authenticated
  USING (public.has_min_role(auth.uid(), 'general_manager'::public.app_role))
  WITH CHECK (public.has_min_role(auth.uid(), 'general_manager'::public.app_role));

CREATE TRIGGER guest_preferences_set_updated_at
  BEFORE UPDATE ON public.guest_preferences FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- Guest communications (all touchpoints)
CREATE TABLE public.guest_communications (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  guest_id UUID NOT NULL REFERENCES public.guests(id) ON DELETE CASCADE,
  channel TEXT NOT NULL DEFAULT 'email' CHECK (channel IN ('email','sms','whatsapp','call','in-person')),
  direction TEXT NOT NULL DEFAULT 'outbound' CHECK (direction IN ('inbound','outbound')),
  subject TEXT,
  body TEXT,
  status TEXT NOT NULL DEFAULT 'sent' CHECK (status IN ('sent','delivered','read','failed')),
  sent_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  campaign_id UUID REFERENCES public.marketing_campaigns(id) ON DELETE SET NULL,
  external_message_id TEXT,
  metadata JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_by UUID REFERENCES auth.users(id),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

GRANT SELECT, INSERT, UPDATE, DELETE ON public.guest_communications TO authenticated;

GRANT ALL ON public.guest_communications TO service_role;

ALTER TABLE public.guest_communications ENABLE ROW LEVEL SECURITY;

CREATE POLICY guest_communications_read ON public.guest_communications FOR SELECT TO authenticated
  USING (public.has_min_role(auth.uid(), 'receptionist'::public.app_role));

CREATE POLICY guest_communications_write ON public.guest_communications FOR ALL TO authenticated
  USING (public.has_min_role(auth.uid(), 'general_manager'::public.app_role))
  WITH CHECK (public.has_min_role(auth.uid(), 'general_manager'::public.app_role));

CREATE INDEX idx_guest_communications_guest ON public.guest_communications(guest_id);

CREATE INDEX idx_guest_communications_created ON public.guest_communications(created_at DESC);

-- Seed loyalty tiers
INSERT INTO public.loyalty_program (tier_name, tier_level, min_points, benefits, perks) VALUES
  ('Member', 1, 0, '[]'::jsonb, ARRAY[]::text[]),
  ('Silver', 2, 500, '["late_checkout","room_upgrade"]'::jsonb, ARRAY['Late checkout (2 PM)', 'Room upgrade subject to availability']),
  ('Gold', 3, 1500, '["late_checkout","room_upgrade","welcome_amenity","points_bonus"]'::jsonb, ARRAY['Late checkout (4 PM)', 'Guaranteed room upgrade', 'Welcome amenity', '10% points bonus']),
  ('Platinum', 4, 4000, '["late_checkout","room_upgrade","welcome_amenity","points_bonus","lounge_access","priority_reservations"]'::jsonb, ARRAY['Late checkout (6 PM)', 'Suite upgrade subject to availability', 'Welcome amenity', '15% points bonus', 'Executive lounge access', 'Priority reservations']),
  ('Diamond', 5, 10000, '["late_checkout","room_upgrade","welcome_amenity","points_bonus","lounge_access","priority_reservations","personal_host"]'::jsonb, ARRAY['Late checkout (8 PM)', 'Suite upgrade guaranteed', 'Welcome amenity', '20% points bonus', 'Executive lounge access', 'Priority reservations', 'Personal host']);

-- ==================== migrations/20261018000000_operations_phase3.sql ====================
-- =========== PHASE 3: OPERATIONS ===========
-- Housekeeping checklists, Maintenance work orders, Asset inventory

-- =========== HOUSEKEEPING CHECKLISTS ===========
CREATE TABLE IF NOT EXISTS public.housekeeping_checklists (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  room_type text NOT NULL,
  name text NOT NULL,
  items jsonb NOT NULL DEFAULT '[]'::jsonb,
  is_active boolean NOT NULL DEFAULT true,
  created_by uuid REFERENCES auth.users(id),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

GRANT SELECT, INSERT, UPDATE, DELETE ON public.housekeeping_checklists TO authenticated;

GRANT ALL ON public.housekeeping_checklists TO service_role;

ALTER TABLE public.housekeeping_checklists ENABLE ROW LEVEL SECURITY;

CREATE POLICY "hkcl read all staff" ON public.housekeeping_checklists FOR SELECT TO authenticated USING (true);

CREATE POLICY "hkcl write manager+" ON public.housekeeping_checklists FOR ALL TO authenticated
  USING (public.has_min_role(auth.uid(), 'general_manager'::public.app_role))
  WITH CHECK (public.has_min_role(auth.uid(), 'general_manager'::public.app_role));
CREATE TRIGGER t_hkcl_updated BEFORE UPDATE ON public.housekeeping_checklists FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- =========== MAINTENANCE WORK ORDERS ===========
CREATE TABLE IF NOT EXISTS public.maintenance_work_orders (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  ticket_id uuid REFERENCES public.maintenance_tickets(id) ON DELETE SET NULL,
  vendor_name text,
  po_number text,
  invoice_url text,
  amount numeric(12,2),
  warranty_expiry date,
  status text NOT NULL DEFAULT 'draft' CHECK (status IN ('draft','sent','paid','closed')),
  created_by uuid REFERENCES auth.users(id),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.maintenance_work_orders TO authenticated;
GRANT ALL ON public.maintenance_work_orders TO service_role;
ALTER TABLE public.maintenance_work_orders ENABLE ROW LEVEL SECURITY;
CREATE POLICY "mwo read all staff" ON public.maintenance_work_orders FOR SELECT TO authenticated USING (true);
CREATE POLICY "mwo write manager+" ON public.maintenance_work_orders FOR ALL TO authenticated
  USING (public.has_min_role(auth.uid(), 'general_manager'::public.app_role))
  WITH CHECK (public.has_min_role(auth.uid(), 'general_manager'::public.app_role));
CREATE TRIGGER t_mwo_updated BEFORE UPDATE ON public.maintenance_work_orders FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- =========== PREVENTIVE MAINTENANCE ===========
CREATE TABLE IF NOT EXISTS public.preventive_maintenance (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  asset_id uuid,
  title text NOT NULL,
  description text,
  frequency_days int NOT NULL DEFAULT 30,
  last_done_at timestamptz,
  next_due_at timestamptz,
  is_active boolean NOT NULL DEFAULT true,
  created_by uuid REFERENCES auth.users(id),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.preventive_maintenance TO authenticated;
GRANT ALL ON public.preventive_maintenance TO service_role;
ALTER TABLE public.preventive_maintenance ENABLE ROW LEVEL SECURITY;
CREATE POLICY "pm read all staff" ON public.preventive_maintenance FOR SELECT TO authenticated USING (true);
CREATE POLICY "pm write manager+" ON public.preventive_maintenance FOR ALL TO authenticated
  USING (public.has_min_role(auth.uid(), 'general_manager'::public.app_role))
  WITH CHECK (public.has_min_role(auth.uid(), 'general_manager'::public.app_role));
CREATE TRIGGER t_pm_updated BEFORE UPDATE ON public.preventive_maintenance FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- =========== ASSET INVENTORY ===========
CREATE TABLE IF NOT EXISTS public.asset_inventory (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  category text NOT NULL,
  location text,
  room_id uuid REFERENCES public.rooms(id) ON DELETE SET NULL,
  serial_number text,
  purchase_date date,
  purchase_cost numeric(12,2),
  warranty_expiry date,
  status text NOT NULL DEFAULT 'active' CHECK (status IN ('active','in_repair','retired','lost')),
  condition text NOT NULL DEFAULT 'good' CHECK (condition IN ('excellent','good','fair','poor')),
  notes text,
  created_by uuid REFERENCES auth.users(id),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.asset_inventory TO authenticated;
GRANT ALL ON public.asset_inventory TO service_role;
ALTER TABLE public.asset_inventory ENABLE ROW LEVEL SECURITY;
CREATE POLICY "asset read all staff" ON public.asset_inventory FOR SELECT TO authenticated USING (true);
CREATE POLICY "asset write manager+" ON public.asset_inventory FOR ALL TO authenticated
  USING (public.has_min_role(auth.uid(), 'general_manager'::public.app_role))
  WITH CHECK (public.has_min_role(auth.uid(), 'general_manager'::public.app_role));

CREATE INDEX IF NOT EXISTS idx_asset_category ON public.asset_inventory(category);

CREATE INDEX IF NOT EXISTS idx_asset_status ON public.asset_inventory(status);

CREATE INDEX IF NOT EXISTS idx_asset_room ON public.asset_inventory(room_id);

CREATE TRIGGER t_asset_updated BEFORE UPDATE ON public.asset_inventory FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- ==================== migrations/20261018020000_payments_phase4.sql ====================
-- =========== PHASE 4: PAYMENTS ===========
-- Payment gateway integration: payment orders, immutable event log, refunds.
-- All monetary amounts are stored in integer paise. Currency is explicit (ISO 4217).

-- =========== PAYMENT ORDERS ===========
CREATE TABLE IF NOT EXISTS public.payment_orders (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  reservation_id uuid REFERENCES public.reservations(id) ON DELETE SET NULL,
  guest_id uuid,
  amount_paise bigint NOT NULL CHECK (amount_paise >= 0),
  currency text NOT NULL DEFAULT 'INR' CHECK (currency ~ '^[A-Z]{3}$'),
  status text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending','authorized','captured','failed','refunded','partially_refunded','voided')),
  gateway text NOT NULL DEFAULT 'sandbox' CHECK (gateway IN ('sandbox','razorpay','stripe')),
  gateway_reference text UNIQUE,
  idempotency_key text UNIQUE,
  metadata jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

GRANT SELECT, INSERT, UPDATE, DELETE ON public.payment_orders TO authenticated;

GRANT ALL ON public.payment_orders TO service_role;

ALTER TABLE public.payment_orders ENABLE ROW LEVEL SECURITY;

CREATE POLICY "payment_orders read own" ON public.payment_orders FOR SELECT TO authenticated
  USING (guest_id = auth.uid() OR EXISTS (
    SELECT 1 FROM public.reservations r WHERE r.id = payment_orders.reservation_id AND r.guest_id = auth.uid()
  ));

CREATE POLICY "payment_orders write staff" ON public.payment_orders FOR ALL TO authenticated
  USING (public.has_min_role(auth.uid(), 'receptionist'::public.app_role))
  WITH CHECK (public.has_min_role(auth.uid(), 'receptionist'::public.app_role));

CREATE INDEX IF NOT EXISTS idx_payment_orders_reservation ON public.payment_orders(reservation_id);

CREATE INDEX IF NOT EXISTS idx_payment_orders_status ON public.payment_orders(status);

CREATE INDEX IF NOT EXISTS idx_payment_orders_gateway_ref ON public.payment_orders(gateway_reference);

CREATE INDEX IF NOT EXISTS idx_payment_orders_idempotency ON public.payment_orders(idempotency_key);

CREATE TRIGGER t_payment_orders_updated BEFORE UPDATE ON public.payment_orders FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- =========== PAYMENT EVENTS ===========
-- Immutable, append-only webhook/event history. Idempotency key prevents double-processing.
CREATE TABLE IF NOT EXISTS public.payment_events (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  payment_order_id uuid NOT NULL REFERENCES public.payment_orders(id) ON DELETE CASCADE,
  gateway text NOT NULL,
  event_type text NOT NULL,
  gateway_event_id text NOT NULL,
  idempotency_key text NOT NULL,
  received_at timestamptz NOT NULL DEFAULT now(),
  payload jsonb NOT NULL DEFAULT '{}'::jsonb,
  signature_valid boolean NOT NULL DEFAULT false,
  processed boolean NOT NULL DEFAULT false,
  processing_error text
);

GRANT SELECT, INSERT, UPDATE, DELETE ON public.payment_events TO authenticated;

GRANT ALL ON public.payment_events TO service_role;

ALTER TABLE public.payment_events ENABLE ROW LEVEL SECURITY;

CREATE POLICY "payment_events read own" ON public.payment_events FOR SELECT TO authenticated
  USING (EXISTS (
    SELECT 1 FROM public.payment_orders po WHERE po.id = payment_events.payment_order_id
      AND (po.guest_id = auth.uid() OR EXISTS (
        SELECT 1 FROM public.reservations r WHERE r.id = po.reservation_id AND r.guest_id = auth.uid()
      ))
  ));

CREATE POLICY "payment_events write staff" ON public.payment_events FOR ALL TO authenticated
  USING (public.has_min_role(auth.uid(), 'receptionist'::public.app_role))
  WITH CHECK (public.has_min_role(auth.uid(), 'receptionist'::public.app_role));

CREATE UNIQUE INDEX IF NOT EXISTS idx_payment_events_idempotency ON public.payment_events(idempotency_key);

CREATE INDEX IF NOT EXISTS idx_payment_events_order ON public.payment_events(payment_order_id);
