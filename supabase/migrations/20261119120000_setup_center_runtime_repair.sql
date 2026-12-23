-- Runtime persistence for the authenticated Hotel Setup Center.
-- Deliberately independent from the unreleased SaaS schema.
CREATE TABLE IF NOT EXISTS public.hotel_setup_drafts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(), owner_user_id TEXT NOT NULL,
  organization_key TEXT NOT NULL,
  setup_mode TEXT NOT NULL DEFAULT 'GUIDED_SELF_SERVICE' CHECK (setup_mode IN ('GUIDED_SELF_SERVICE','ASSISTED_ONBOARDING','ENTERPRISE_GROUP')),
  current_step INTEGER NOT NULL DEFAULT 0 CHECK (current_step BETWEEN 0 AND 11),
  completed_steps JSONB NOT NULL DEFAULT '[]'::jsonb,
  step_data JSONB NOT NULL DEFAULT '{}'::jsonb,
  status TEXT NOT NULL DEFAULT 'IN_PROGRESS' CHECK (status IN ('IN_PROGRESS','READY_FOR_AUDIT','ACTIVATED','ABANDONED')),
  fixture_key TEXT, version INTEGER NOT NULL DEFAULT 1,
  last_saved_at TIMESTAMPTZ NOT NULL DEFAULT now(), created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (owner_user_id, organization_key), UNIQUE (owner_user_id, fixture_key)
);
CREATE INDEX IF NOT EXISTS idx_hotel_setup_drafts_owner ON public.hotel_setup_drafts(owner_user_id);
ALTER TABLE public.hotel_setup_drafts ENABLE ROW LEVEL SECURITY;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.hotel_setup_drafts TO authenticated;
GRANT ALL ON public.hotel_setup_drafts TO service_role;
DROP POLICY IF EXISTS hotel_setup_drafts_owner_access ON public.hotel_setup_drafts;
CREATE POLICY hotel_setup_drafts_owner_access ON public.hotel_setup_drafts FOR ALL TO authenticated
  USING (owner_user_id = auth.uid()::text) WITH CHECK (owner_user_id = auth.uid()::text);

CREATE TABLE IF NOT EXISTS public.hotel_domain_verifications (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(), owner_user_id TEXT NOT NULL, hostname TEXT NOT NULL,
  verification_name TEXT NOT NULL, verification_token TEXT NOT NULL,
  ownership_verified BOOLEAN NOT NULL DEFAULT false, cloudflare_active BOOLEAN NOT NULL DEFAULT false,
  diagnostic JSONB NOT NULL DEFAULT '{}'::jsonb, last_checked_at TIMESTAMPTZ, verified_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(), UNIQUE (owner_user_id, hostname)
);
ALTER TABLE public.hotel_domain_verifications ENABLE ROW LEVEL SECURITY;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.hotel_domain_verifications TO authenticated;
GRANT ALL ON public.hotel_domain_verifications TO service_role;
DROP POLICY IF EXISTS hotel_domain_verifications_owner_access ON public.hotel_domain_verifications;
CREATE POLICY hotel_domain_verifications_owner_access ON public.hotel_domain_verifications FOR ALL TO authenticated
  USING (owner_user_id = auth.uid()::text) WITH CHECK (owner_user_id = auth.uid()::text);
