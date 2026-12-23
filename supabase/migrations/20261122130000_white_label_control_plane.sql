-- Persisted white-label control-plane settings. No demo rows are inserted.
CREATE TABLE IF NOT EXISTS public.white_label_settings (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  owner_user_id TEXT NOT NULL UNIQUE,
  partner_name TEXT NOT NULL,
  custom_domain TEXT,
  primary_color TEXT NOT NULL DEFAULT '#0F172A',
  accent_color TEXT NOT NULL DEFAULT '#059669',
  commission_pct NUMERIC(5, 2) NOT NULL DEFAULT 0,
  status TEXT NOT NULL DEFAULT 'DRAFT' CHECK (status IN ('DRAFT', 'ACTIVE', 'SUSPENDED')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS white_label_settings_updated_idx ON public.white_label_settings (updated_at DESC);
COMMENT ON TABLE public.white_label_settings IS 'Persisted white-label configuration. Fleet counts are derived from live property and room records.';
