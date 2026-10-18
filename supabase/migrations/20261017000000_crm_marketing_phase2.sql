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
