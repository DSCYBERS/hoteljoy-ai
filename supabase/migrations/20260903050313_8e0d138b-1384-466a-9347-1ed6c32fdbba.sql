-- ============ MARKET INTELLIGENCE (city events / demand signals) ============

CREATE TABLE public.market_events (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  title text NOT NULL,
  category text NOT NULL DEFAULT 'other'
    CHECK (category IN ('concert','sports','conference','exhibition','festival','wedding_season','religious','political','public_holiday','other')),
  city text NOT NULL DEFAULT '',
  venue text,
  start_date date NOT NULL,
  end_date date NOT NULL,
  expected_attendance integer CHECK (expected_attendance IS NULL OR expected_attendance >= 0),
  impact_score integer NOT NULL DEFAULT 50 CHECK (impact_score BETWEEN 0 AND 100),
  demand_level text NOT NULL DEFAULT 'moderate' CHECK (demand_level IN ('low','moderate','high','extreme')),
  suggested_multiplier numeric(4,2) NOT NULL DEFAULT 1.00 CHECK (suggested_multiplier BETWEEN 0.50 AND 3.00),
  summary text,
  source_name text,
  source_url text,
  is_manual boolean NOT NULL DEFAULT false,
  status text NOT NULL DEFAULT 'detected' CHECK (status IN ('detected','confirmed','dismissed','applied')),
  applied_at timestamptz,
  applied_by uuid,
  created_by uuid,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE UNIQUE INDEX market_events_dedupe_idx
  ON public.market_events (lower(title), start_date, lower(city));
CREATE INDEX market_events_start_date_idx ON public.market_events (start_date);
CREATE INDEX market_events_status_idx ON public.market_events (status);

GRANT SELECT, INSERT, UPDATE, DELETE ON public.market_events TO authenticated;
GRANT ALL ON public.market_events TO service_role;
ALTER TABLE public.market_events ENABLE ROW LEVEL SECURITY;

CREATE POLICY market_events_read ON public.market_events FOR SELECT TO authenticated
  USING (public.has_min_role(auth.uid(), 'receptionist'::public.app_role));
CREATE POLICY market_events_write ON public.market_events FOR INSERT TO authenticated
  WITH CHECK (public.has_min_role(auth.uid(), 'general_manager'::public.app_role));
CREATE POLICY market_events_update ON public.market_events FOR UPDATE TO authenticated
  USING (public.has_min_role(auth.uid(), 'general_manager'::public.app_role))
  WITH CHECK (public.has_min_role(auth.uid(), 'general_manager'::public.app_role));
CREATE POLICY market_events_delete ON public.market_events FOR DELETE TO authenticated
  USING (public.has_min_role(auth.uid(), 'general_manager'::public.app_role));

CREATE TRIGGER market_events_set_updated_at
  BEFORE UPDATE ON public.market_events
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- ---------------- scan history ----------------
CREATE TABLE public.market_event_scans (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  city text NOT NULL DEFAULT '',
  model text,
  events_found integer NOT NULL DEFAULT 0,
  events_new integer NOT NULL DEFAULT 0,
  status text NOT NULL DEFAULT 'success' CHECK (status IN ('success','failed','partial')),
  error text,
  ran_by uuid,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX market_event_scans_created_idx ON public.market_event_scans (created_at DESC);

GRANT SELECT, INSERT ON public.market_event_scans TO authenticated;
GRANT ALL ON public.market_event_scans TO service_role;
ALTER TABLE public.market_event_scans ENABLE ROW LEVEL SECURITY;

CREATE POLICY market_scans_read ON public.market_event_scans FOR SELECT TO authenticated
  USING (public.has_min_role(auth.uid(), 'receptionist'::public.app_role));
CREATE POLICY market_scans_insert ON public.market_event_scans FOR INSERT TO authenticated
  WITH CHECK (public.has_min_role(auth.uid(), 'general_manager'::public.app_role));

-- ---------------- settings (single row) ----------------
CREATE TABLE public.market_settings (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  singleton boolean NOT NULL DEFAULT true UNIQUE,
  city text NOT NULL DEFAULT '',
  state text,
  country text NOT NULL DEFAULT 'India',
  notify_min_impact integer NOT NULL DEFAULT 60 CHECK (notify_min_impact BETWEEN 0 AND 100),
  auto_scan_enabled boolean NOT NULL DEFAULT true,
  last_scan_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

GRANT SELECT, INSERT, UPDATE ON public.market_settings TO authenticated;
GRANT ALL ON public.market_settings TO service_role;
ALTER TABLE public.market_settings ENABLE ROW LEVEL SECURITY;

CREATE POLICY market_settings_read ON public.market_settings FOR SELECT TO authenticated
  USING (public.has_min_role(auth.uid(), 'receptionist'::public.app_role));
CREATE POLICY market_settings_insert ON public.market_settings FOR INSERT TO authenticated
  WITH CHECK (public.has_min_role(auth.uid(), 'general_manager'::public.app_role));
CREATE POLICY market_settings_update ON public.market_settings FOR UPDATE TO authenticated
  USING (public.has_min_role(auth.uid(), 'general_manager'::public.app_role))
  WITH CHECK (public.has_min_role(auth.uid(), 'general_manager'::public.app_role));

CREATE TRIGGER market_settings_set_updated_at
  BEFORE UPDATE ON public.market_settings
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

INSERT INTO public.market_settings (singleton, city, state, country)
SELECT true, COALESCE(NULLIF(h.city, ''), ''), h.state, 'India'
FROM public.hotel_settings h
LIMIT 1
ON CONFLICT (singleton) DO NOTHING;

INSERT INTO public.market_settings (singleton) VALUES (true)
ON CONFLICT (singleton) DO NOTHING;