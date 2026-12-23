-- Idempotent OTA Provider Registry & Connections Migration for Neon PostgreSQL
-- Uses valid RFC 4122 v4 UUIDs so strict Zod v4 UUID validation passes everywhere.

CREATE TABLE IF NOT EXISTS public.ota_providers (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  slug text NOT NULL UNIQUE,
  name text NOT NULL,
  category text NOT NULL DEFAULT 'ota',
  logo_text text,
  website text,
  docs_url text,
  description text,
  integration_guide text,
  auth_method text NOT NULL DEFAULT 'api_key',
  capabilities jsonb NOT NULL DEFAULT '{}'::jsonb,
  rate_limit_per_min integer NOT NULL DEFAULT 60,
  requires_certification boolean NOT NULL DEFAULT true,
  requires_partner_approval boolean NOT NULL DEFAULT true,
  self_service boolean NOT NULL DEFAULT false,
  sandbox_supported boolean NOT NULL DEFAULT false,
  production_supported boolean NOT NULL DEFAULT true,
  default_commission_pct numeric(5,2) NOT NULL DEFAULT 15,
  is_live boolean NOT NULL DEFAULT true,
  sort_order integer NOT NULL DEFAULT 100,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- Seed canonical OTA providers with stable RFC 4122 v4 UUIDs
INSERT INTO public.ota_providers (
  id, slug, name, category, logo_text, website, docs_url, description, integration_guide,
  auth_method, capabilities, rate_limit_per_min, requires_certification, requires_partner_approval,
  self_service, sandbox_supported, production_supported, default_commission_pct, is_live, sort_order
) VALUES
  (
    '11111111-1111-4111-8111-111111111101',
    'booking-com',
    'Booking.com',
    'ota',
    'BK',
    'https://admin.booking.com',
    'https://developers.booking.com/connectivity/docs',
    'Official Booking.com Connectivity Hub integration for live availability, rates, and reservations.',
    'Requires a Booking.com Connectivity Partner agreement and property-level XML/JSON credentials.',
    'basic',
    '{"pull_reservations":true,"push_inventory":true,"push_rates":true,"cancellations":true,"modifications":true}'::jsonb,
    60, true, true, true, true, true, 15.00, true, 1
  ),
  (
    '11111111-1111-4111-8111-111111111102',
    'expedia',
    'Expedia Group',
    'ota',
    'EX',
    'https://www.expediapartnercentral.com',
    'https://developers.expediagroup.com/supply',
    'Expedia Partner Central and Lodging Supply APIs for multi-brand distribution (Expedia, Hotels.com, Vrbo).',
    'Obtain EQC/Lodging Supply API credentials from Expedia Partner Central.',
    'basic',
    '{"pull_reservations":true,"push_inventory":true,"push_rates":true,"cancellations":true,"modifications":true}'::jsonb,
    60, true, true, true, true, true, 18.00, true, 2
  ),
  (
    '11111111-1111-4111-8111-111111111103',
    'agoda',
    'Agoda',
    'ota',
    'AG',
    'https://ycs.agoda.com',
    'https://developers.agoda.com',
    'Agoda YCS Channel Manager connectivity for Asian and global travelers.',
    'Request API key via Agoda YCS Connectivity portal.',
    'api_key',
    '{"pull_reservations":true,"push_inventory":true,"push_rates":true,"cancellations":true,"modifications":true}'::jsonb,
    60, true, true, true, true, true, 16.00, true, 3
  ),
  (
    '11111111-1111-4111-8111-111111111104',
    'airbnb',
    'Airbnb',
    'ota',
    'AB',
    'https://www.airbnb.com',
    'https://developer.airbnb.com',
    'Airbnb vacation rental, villa, and boutique hotel distribution with two-way sync.',
    'Authorize via Airbnb OAuth 2.0 partner application.',
    'oauth2',
    '{"pull_reservations":true,"push_inventory":true,"push_rates":true,"cancellations":true,"modifications":true}'::jsonb,
    60, false, false, true, true, true, 14.00, true, 4
  ),
  (
    '11111111-1111-4111-8111-111111111105',
    'makemytrip',
    'MakeMyTrip / Goibibo',
    'regional_ota',
    'MMT',
    'https://hotelinbuzz.makemytrip.com',
    'https://hotelinbuzz.makemytrip.com',
    'Go-MMT direct hotel connectivity across India''s largest domestic OTA network.',
    'Generate Go-MMT channel manager API key in InBuzz.',
    'api_key',
    '{"pull_reservations":true,"push_inventory":true,"push_rates":true,"cancellations":true,"modifications":true}'::jsonb,
    60, false, false, true, false, true, 18.00, true, 5
  ),
  (
    '11111111-1111-4111-8111-111111111106',
    'trip-com',
    'Trip.com',
    'ota',
    'TC',
    'https://ebooking.trip.com',
    'https://ebooking.trip.com',
    'Trip.com & Ctrip Global Partner connectivity reaching international and Chinese guests.',
    'Requires Trip.com eBooking partner certification.',
    'api_key',
    '{"pull_reservations":true,"push_inventory":true,"push_rates":true,"cancellations":true,"modifications":true}'::jsonb,
    60, true, true, true, true, true, 15.00, true, 6
  ),
  (
    '11111111-1111-4111-8111-111111111107',
    'google-hotel',
    'Google Hotel Center',
    'metasearch',
    'GH',
    'https://hotelcenter.google.com',
    'https://developers.google.com/hotels',
    'Direct pricing feed and Free Booking Links (0% commission) on Google Maps & Search.',
    'Connect your Hotel Center Account ID and ARI feed key.',
    'api_key',
    '{"push_inventory":true,"push_rates":true}'::jsonb,
    120, false, false, true, true, true, 0.00, true, 7
  ),
  (
    '11111111-1111-4111-8111-111111111108',
    'sandbox',
    'AI Hotel OS Sandbox',
    'sandbox',
    'SBX',
    'https://aihotelos.dscyber.in',
    'https://aihotelos.dscyber.in/ota/marketplace',
    'Built-in end-to-end distribution simulator for testing ARI push, booking ingestion, and retry recovery.',
    'No external credentials required — ready for local sandbox testing.',
    'none',
    '{"pull_reservations":true,"push_inventory":true,"push_rates":true,"cancellations":true,"modifications":true}'::jsonb,
    120, false, false, true, true, false, 10.00, true, 8
  )
ON CONFLICT (slug) DO UPDATE SET
  name = EXCLUDED.name,
  category = EXCLUDED.category,
  logo_text = EXCLUDED.logo_text,
  website = EXCLUDED.website,
  docs_url = EXCLUDED.docs_url,
  description = EXCLUDED.description,
  integration_guide = EXCLUDED.integration_guide,
  auth_method = EXCLUDED.auth_method,
  capabilities = EXCLUDED.capabilities,
  requires_certification = EXCLUDED.requires_certification,
  requires_partner_approval = EXCLUDED.requires_partner_approval,
  self_service = EXCLUDED.self_service,
  sandbox_supported = EXCLUDED.sandbox_supported,
  production_supported = EXCLUDED.production_supported,
  default_commission_pct = EXCLUDED.default_commission_pct,
  is_live = EXCLUDED.is_live,
  sort_order = EXCLUDED.sort_order,
  updated_at = now();

CREATE TABLE IF NOT EXISTS public.ota_connections (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  provider_id uuid NOT NULL REFERENCES public.ota_providers(id) ON DELETE RESTRICT,
  label text NOT NULL,
  status text NOT NULL DEFAULT 'draft',
  health text NOT NULL DEFAULT 'unknown',
  credentials_ciphertext text,
  credential_hint text,
  credentials_expire_at timestamptz,
  external_property_id text,
  external_property_name text,
  commission_pct numeric(5,2) NOT NULL DEFAULT 15,
  sync_settings jsonb NOT NULL DEFAULT '{"pull_reservations":true,"push_inventory":true,"push_rates":true,"interval_minutes":15,"auto_confirm":true}'::jsonb,
  tax_settings jsonb NOT NULL DEFAULT '{"gst_pct":12,"prices_include_tax":false}'::jsonb,
  wizard_step text NOT NULL DEFAULT 'auth',
  onboarding_progress jsonb NOT NULL DEFAULT '{}'::jsonb,
  idempotency_key text,
  last_sync_at timestamptz,
  last_success_at timestamptz,
  last_error text,
  last_error_at timestamptz,
  consecutive_failures integer NOT NULL DEFAULT 0,
  created_by uuid NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_ota_connections_provider ON public.ota_connections(provider_id);
CREATE INDEX IF NOT EXISTS idx_ota_connections_owner ON public.ota_connections(created_by);
CREATE UNIQUE INDEX IF NOT EXISTS idx_ota_connections_idempotency ON public.ota_connections(created_by, idempotency_key) WHERE idempotency_key IS NOT NULL;

CREATE TABLE IF NOT EXISTS public.ota_room_mappings (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  connection_id uuid NOT NULL REFERENCES public.ota_connections(id) ON DELETE CASCADE,
  room_type_id uuid,
  room_id uuid,
  external_room_code text NOT NULL,
  external_room_name text,
  allocation integer NOT NULL DEFAULT 0,
  active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (connection_id, external_room_code)
);

CREATE TABLE IF NOT EXISTS public.ota_rate_plan_mappings (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  connection_id uuid NOT NULL REFERENCES public.ota_connections(id) ON DELETE CASCADE,
  room_mapping_id uuid REFERENCES public.ota_room_mappings(id) ON DELETE CASCADE,
  internal_plan_code text NOT NULL DEFAULT 'BAR',
  internal_plan_name text NOT NULL DEFAULT 'Best Available Rate',
  external_rate_plan_code text NOT NULL,
  external_rate_plan_name text,
  markup_pct numeric(6,2) NOT NULL DEFAULT 0,
  gst_pct numeric(5,2) NOT NULL DEFAULT 12,
  prices_include_tax boolean NOT NULL DEFAULT false,
  active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (connection_id, external_rate_plan_code)
);

CREATE TABLE IF NOT EXISTS public.ota_sync_jobs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  connection_id uuid NOT NULL REFERENCES public.ota_connections(id) ON DELETE CASCADE,
  kind text NOT NULL,
  status text NOT NULL DEFAULT 'queued',
  payload jsonb NOT NULL DEFAULT '{}'::jsonb,
  attempts integer NOT NULL DEFAULT 0,
  max_attempts integer NOT NULL DEFAULT 3,
  last_error text,
  scheduled_at timestamptz NOT NULL DEFAULT now(),
  started_at timestamptz,
  finished_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.ota_sync_events (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  connection_id uuid REFERENCES public.ota_connections(id) ON DELETE CASCADE,
  kind text NOT NULL,
  message text NOT NULL,
  meta jsonb NOT NULL DEFAULT '{}'::jsonb,
  actor_id uuid,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.ota_reservations (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  connection_id uuid NOT NULL REFERENCES public.ota_connections(id) ON DELETE CASCADE,
  external_reservation_id text NOT NULL,
  guest_name text,
  status text NOT NULL DEFAULT 'confirmed',
  check_in date,
  check_out date,
  total numeric(12,2),
  payload jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (connection_id, external_reservation_id)
);
