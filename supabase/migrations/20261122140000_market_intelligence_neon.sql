-- Market Intelligence control data on Neon. No demo rows are inserted.
CREATE TABLE IF NOT EXISTS public.market_settings (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  owner_user_id TEXT NOT NULL UNIQUE,
  city TEXT NOT NULL DEFAULT '',
  state TEXT,
  country TEXT NOT NULL DEFAULT 'India',
  notify_min_impact INTEGER NOT NULL DEFAULT 60 CHECK (notify_min_impact BETWEEN 0 AND 100),
  auto_scan_enabled BOOLEAN NOT NULL DEFAULT TRUE,
  last_scan_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS public.market_events (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  owner_user_id TEXT NOT NULL,
  title TEXT NOT NULL,
  category TEXT NOT NULL DEFAULT 'other',
  city TEXT NOT NULL DEFAULT '',
  venue TEXT,
  start_date DATE NOT NULL,
  end_date DATE NOT NULL,
  expected_attendance INTEGER,
  impact_score INTEGER NOT NULL DEFAULT 50 CHECK (impact_score BETWEEN 0 AND 100),
  demand_level TEXT NOT NULL DEFAULT 'moderate',
  suggested_multiplier NUMERIC(4,2) NOT NULL DEFAULT 1.00,
  summary TEXT,
  source_name TEXT,
  source_url TEXT,
  is_manual BOOLEAN NOT NULL DEFAULT FALSE,
  status TEXT NOT NULL DEFAULT 'detected',
  applied_at TIMESTAMPTZ,
  applied_by TEXT,
  created_by TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (owner_user_id, title, start_date, city)
);
CREATE INDEX IF NOT EXISTS market_events_owner_start_idx ON public.market_events (owner_user_id, start_date);
CREATE TABLE IF NOT EXISTS public.market_event_scans (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  owner_user_id TEXT NOT NULL,
  city TEXT NOT NULL DEFAULT '',
  model TEXT,
  events_found INTEGER NOT NULL DEFAULT 0,
  events_new INTEGER NOT NULL DEFAULT 0,
  status TEXT NOT NULL DEFAULT 'success',
  error TEXT,
  ran_by TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS market_event_scans_owner_created_idx ON public.market_event_scans (owner_user_id, created_at DESC);
