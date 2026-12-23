-- AI Hotel OS schema — part 5 of 7
-- Paste this file into the Supabase SQL Editor and Run. Run parts in order.
set statement_timeout = '900s';

CREATE OR REPLACE FUNCTION public.ota_release_inventory(
  _room_type_id uuid, _check_in date, _check_out date, _rooms integer DEFAULT 1
) RETURNS jsonb
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE d date;
BEGIN
  IF _room_type_id IS NULL OR _check_in IS NULL OR _check_out IS NULL THEN
    RETURN jsonb_build_object('ok', true, 'skipped', true);
  END IF;
  PERFORM pg_advisory_xact_lock(hashtext(_room_type_id::text));
  d := _check_in;
  WHILE d < _check_out LOOP
    UPDATE public.ota_inventory_overrides
      SET blocked = GREATEST(0, blocked - _rooms), published_at = NULL
      WHERE room_type_id = _room_type_id AND connection_id IS NULL AND for_date = d;
    d := d + 1;
  END LOOP;
  RETURN jsonb_build_object('ok', true);
END $$;

REVOKE EXECUTE ON FUNCTION public.ota_hold_inventory(uuid, date, date, integer) FROM PUBLIC, anon;

REVOKE EXECUTE ON FUNCTION public.ota_release_inventory(uuid, date, date, integer) FROM PUBLIC, anon;

GRANT EXECUTE ON FUNCTION public.ota_hold_inventory(uuid, date, date, integer) TO authenticated, service_role;

GRANT EXECUTE ON FUNCTION public.ota_release_inventory(uuid, date, date, integer) TO authenticated, service_role;

-- 6. demo plugin provider (proves plugin-only onboarding)
INSERT INTO public.ota_providers (slug, name, category, logo_text, website, description, integration_guide,
  auth_method, capabilities, rate_limit_per_min, requires_certification, self_service,
  default_commission_pct, is_live, sort_order)
VALUES ('demo-partner', 'Demo Partner (plugin test)', 'sandbox', 'DP', null,
  'A mock channel added purely through the connector plugin folder — used to verify that new partners need no core code changes.',
  'No credentials required. Connect it, map a room type, and run a test sync.',
  'none', '{"pull_reservations":true,"push_inventory":true,"push_rates":true,"push_restrictions":true,"cancellations":true,"modifications":true,"content":false}'::jsonb,
  120, false, true, 12, true, 95)
ON CONFLICT (slug) DO NOTHING;

-- ==================== migrations/20260808021857_1dd71637-c93e-451c-b0b5-e64e722d81f0.sql ====================
REVOKE EXECUTE ON FUNCTION public.ota_hold_inventory(uuid, date, date, integer) FROM authenticated;

REVOKE EXECUTE ON FUNCTION public.ota_release_inventory(uuid, date, date, integer) FROM authenticated;

-- ==================== migrations/20260809133247_ee6cffe1-6d03-426a-83f0-0505909774f4.sql ====================
-- 1) next_invoice_number: allow trusted server (service_role) calls, revoke direct client access
CREATE OR REPLACE FUNCTION public.next_invoice_number(_fy text, _prefix text)
 RETURNS text
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE n integer;
BEGIN
  -- When invoked with an end-user session, require billing privileges.
  -- Trusted server-side calls (service_role, no auth.uid()) are pre-authorized in application code.
  IF auth.uid() IS NOT NULL AND NOT public.has_min_role(auth.uid(), 'receptionist'::public.app_role) THEN
    RAISE EXCEPTION 'insufficient privileges';
  END IF;
  INSERT INTO public.invoice_sequences(financial_year, last_number) VALUES (_fy, 1)
  ON CONFLICT (financial_year) DO UPDATE SET last_number = public.invoice_sequences.last_number + 1
  RETURNING last_number INTO n;
  RETURN _prefix || '/' || _fy || '/' || lpad(n::text, 5, '0');
END; $function$;

REVOKE ALL ON FUNCTION public.next_invoice_number(text, text) FROM PUBLIC, anon, authenticated;

GRANT EXECUTE ON FUNCTION public.next_invoice_number(text, text) TO service_role;

-- 2) Functions not needed by any client or RLS policy: server-side only
REVOKE ALL ON FUNCTION public.max_role(uuid) FROM PUBLIC, anon, authenticated;

GRANT EXECUTE ON FUNCTION public.max_role(uuid) TO service_role;

REVOKE ALL ON FUNCTION public.signup_is_open() FROM PUBLIC, anon, authenticated;

GRANT EXECUTE ON FUNCTION public.signup_is_open() TO service_role;

-- 3) role_rank: hierarchy helper must not be reachable by anonymous callers
REVOKE ALL ON FUNCTION public.role_rank(public.app_role) FROM PUBLIC, anon;

GRANT EXECUTE ON FUNCTION public.role_rank(public.app_role) TO authenticated, service_role;

COMMENT ON FUNCTION public.role_rank(public.app_role) IS
  'Immutable role hierarchy ranking (super_admin 100 > hotel_owner 80 > general_manager 60 > receptionist/accountant 40 > housekeeping/restaurant_staff/maintenance 20). Fixed search_path, no table reads, cannot be influenced by user data.';

-- 4) invoice_sequences: writes only via next_invoice_number (service_role). Deny client writes explicitly.
DROP POLICY IF EXISTS invoice_sequences_no_client_writes ON public.invoice_sequences;

CREATE POLICY invoice_sequences_no_client_writes
  ON public.invoice_sequences AS RESTRICTIVE FOR ALL
  TO anon, authenticated
  USING (false) WITH CHECK (false);

REVOKE INSERT, UPDATE, DELETE ON public.invoice_sequences FROM anon, authenticated;

-- 5) AI conversations/messages: restrictive owner guard so no future permissive policy can widen access
DROP POLICY IF EXISTS aic_owner_only ON public.ai_conversations;

CREATE POLICY aic_owner_only
  ON public.ai_conversations AS RESTRICTIVE FOR ALL
  TO anon, authenticated
  USING (user_id = auth.uid()) WITH CHECK (user_id = auth.uid());

DROP POLICY IF EXISTS aim_owner_only ON public.ai_messages;

CREATE POLICY aim_owner_only
  ON public.ai_messages AS RESTRICTIVE FOR ALL
  TO anon, authenticated
  USING (EXISTS (SELECT 1 FROM public.ai_conversations c WHERE c.id = ai_messages.conversation_id AND c.user_id = auth.uid()))
  WITH CHECK (EXISTS (SELECT 1 FROM public.ai_conversations c WHERE c.id = ai_messages.conversation_id AND c.user_id = auth.uid()));

-- ==================== migrations/20260809134026_dbd979d9-fa90-458d-942e-b5f22d56b438.sql ====================
ALTER TABLE public.guests
  ADD COLUMN IF NOT EXISTS company_id uuid REFERENCES public.companies(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS company_contact_id uuid REFERENCES public.company_contacts(id) ON DELETE SET NULL;

CREATE INDEX IF NOT EXISTS guests_full_name_lower_idx ON public.guests (lower(full_name));

CREATE INDEX IF NOT EXISTS guests_email_lower_idx ON public.guests (lower(email));

CREATE INDEX IF NOT EXISTS guests_phone_idx ON public.guests (phone);

CREATE INDEX IF NOT EXISTS guests_company_id_idx ON public.guests (company_id);

CREATE INDEX IF NOT EXISTS guests_company_contact_id_idx ON public.guests (company_contact_id);

-- Block bookings for blacklisted guests
CREATE OR REPLACE FUNCTION public.block_blacklisted_guest()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = public
AS $$
DECLARE blocked boolean;
BEGIN
  SELECT is_blacklisted INTO blocked FROM public.guests WHERE id = NEW.guest_id;
  IF COALESCE(blocked, false) AND NEW.status NOT IN ('cancelled', 'no_show') THEN
    RAISE EXCEPTION 'This guest is blacklisted and cannot be booked. Remove the blacklist flag first.';
  END IF;
  RETURN NEW;
END; $$;

DROP TRIGGER IF EXISTS trg_block_blacklisted_guest ON public.reservations;

CREATE TRIGGER trg_block_blacklisted_guest
  BEFORE INSERT OR UPDATE OF guest_id, status ON public.reservations
  FOR EACH ROW EXECUTE FUNCTION public.block_blacklisted_guest();

-- Guest ID document storage: receptionist and above only
DROP POLICY IF EXISTS "guest_docs_read" ON storage.objects;

CREATE POLICY "guest_docs_read" ON storage.objects
  FOR SELECT TO authenticated
  USING (bucket_id = 'guest-documents' AND public.has_min_role(auth.uid(), 'receptionist'::public.app_role));

DROP POLICY IF EXISTS "guest_docs_insert" ON storage.objects;

CREATE POLICY "guest_docs_insert" ON storage.objects
  FOR INSERT TO authenticated
  WITH CHECK (bucket_id = 'guest-documents' AND public.has_min_role(auth.uid(), 'receptionist'::public.app_role));

DROP POLICY IF EXISTS "guest_docs_update" ON storage.objects;

CREATE POLICY "guest_docs_update" ON storage.objects
  FOR UPDATE TO authenticated
  USING (bucket_id = 'guest-documents' AND public.has_min_role(auth.uid(), 'receptionist'::public.app_role))
  WITH CHECK (bucket_id = 'guest-documents' AND public.has_min_role(auth.uid(), 'receptionist'::public.app_role));

DROP POLICY IF EXISTS "guest_docs_delete" ON storage.objects;

CREATE POLICY "guest_docs_delete" ON storage.objects
  FOR DELETE TO authenticated
  USING (bucket_id = 'guest-documents' AND public.has_min_role(auth.uid(), 'general_manager'::public.app_role));

-- ==================== migrations/20260810011241_0a42c9c3-995d-43d3-bcb2-8b5c4d14b385.sql ====================
-- 1. Reservation source / direct booking fields
ALTER TABLE public.reservations
  ADD COLUMN IF NOT EXISTS source text NOT NULL DEFAULT 'front_desk',
  ADD COLUMN IF NOT EXISTS room_type_id uuid REFERENCES public.room_types(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS adults integer NOT NULL DEFAULT 1,
  ADD COLUMN IF NOT EXISTS children integer NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS booking_reference text;

CREATE UNIQUE INDEX IF NOT EXISTS reservations_booking_reference_key
  ON public.reservations(booking_reference) WHERE booking_reference IS NOT NULL;

CREATE INDEX IF NOT EXISTS reservations_source_idx ON public.reservations(source);

CREATE INDEX IF NOT EXISTS reservations_dates_idx ON public.reservations(check_in, check_out);

-- 2. Revenue management settings per room type
CREATE TABLE IF NOT EXISTS public.revenue_settings (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  room_type_id uuid NOT NULL UNIQUE REFERENCES public.room_types(id) ON DELETE CASCADE,
  min_price numeric NOT NULL DEFAULT 0,
  max_price numeric NOT NULL DEFAULT 0,
  target_occupancy numeric NOT NULL DEFAULT 75,
  aggressiveness numeric NOT NULL DEFAULT 1,
  auto_publish boolean NOT NULL DEFAULT false,
  enabled boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

GRANT SELECT, INSERT, UPDATE, DELETE ON public.revenue_settings TO authenticated;

GRANT ALL ON public.revenue_settings TO service_role;

ALTER TABLE public.revenue_settings ENABLE ROW LEVEL SECURITY;

CREATE POLICY "revenue_settings_read" ON public.revenue_settings FOR SELECT TO authenticated
  USING (public.has_min_role(auth.uid(), 'general_manager'::public.app_role));

CREATE POLICY "revenue_settings_write" ON public.revenue_settings FOR ALL TO authenticated
  USING (public.has_min_role(auth.uid(), 'hotel_owner'::public.app_role))
  WITH CHECK (public.has_min_role(auth.uid(), 'hotel_owner'::public.app_role));

CREATE TRIGGER trg_revenue_settings_updated BEFORE UPDATE ON public.revenue_settings
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- 3. Pricing recommendations
CREATE TABLE IF NOT EXISTS public.revenue_recommendations (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  room_type_id uuid NOT NULL REFERENCES public.room_types(id) ON DELETE CASCADE,
  for_date date NOT NULL,
  current_price numeric NOT NULL,
  recommended_price numeric NOT NULL,
  occupancy_pct numeric NOT NULL DEFAULT 0,
  pace_delta integer NOT NULL DEFAULT 0,
  reason text NOT NULL,
  source text NOT NULL DEFAULT 'engine',
  status text NOT NULL DEFAULT 'pending',
  applied_by uuid,
  applied_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (room_type_id, for_date, status)
);

GRANT SELECT, INSERT, UPDATE, DELETE ON public.revenue_recommendations TO authenticated;

GRANT ALL ON public.revenue_recommendations TO service_role;

ALTER TABLE public.revenue_recommendations ENABLE ROW LEVEL SECURITY;

CREATE POLICY "revenue_recs_read" ON public.revenue_recommendations FOR SELECT TO authenticated
  USING (public.has_min_role(auth.uid(), 'general_manager'::public.app_role));

CREATE POLICY "revenue_recs_write" ON public.revenue_recommendations FOR ALL TO authenticated
  USING (public.has_min_role(auth.uid(), 'general_manager'::public.app_role))
  WITH CHECK (public.has_min_role(auth.uid(), 'general_manager'::public.app_role));

CREATE TRIGGER trg_revenue_recs_updated BEFORE UPDATE ON public.revenue_recommendations
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- 4. Shared nightly price engine (mirrors the app-side rate rule engine)
CREATE OR REPLACE FUNCTION public.effective_nightly_price(_room_type_id uuid, _for_date date)
RETURNS numeric
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  price numeric;
  r record;
  adv integer := GREATEST(0, _for_date - CURRENT_DATE);
BEGIN
  SELECT base_price INTO price FROM public.room_types WHERE id = _room_type_id;
  IF price IS NULL THEN RETURN NULL; END IF;
  FOR r IN
    SELECT * FROM public.ota_rate_rules
    WHERE active
      AND connection_id IS NULL
      AND (room_type_id IS NULL OR room_type_id = _room_type_id)
      AND (start_date IS NULL OR _for_date >= start_date)
      AND (end_date IS NULL OR _for_date <= end_date)
      AND (coalesce(array_length(days_of_week, 1), 0) = 0
           OR EXTRACT(DOW FROM _for_date)::int = ANY(days_of_week))
      AND (min_advance_days IS NULL OR adv >= min_advance_days)
      AND (max_advance_days IS NULL OR adv <= max_advance_days)
    ORDER BY priority ASC
  LOOP
    IF r.fixed_price IS NOT NULL THEN price := r.fixed_price;
    ELSIF r.adjustment_type = 'percent' THEN price := price * (1 + r.adjustment_value / 100.0);
    ELSE price := price + r.adjustment_value;
    END IF;
  END LOOP;
  RETURN GREATEST(0, round(price));
END; $$;

REVOKE ALL ON FUNCTION public.effective_nightly_price(uuid, date) FROM PUBLIC;

GRANT EXECUTE ON FUNCTION public.effective_nightly_price(uuid, date) TO authenticated, service_role;

-- 5. Public availability search (no table exposed to anon)
CREATE OR REPLACE FUNCTION public.public_availability(_check_in date, _check_out date, _guests integer DEFAULT 1)
RETURNS TABLE (
  room_type_id uuid, name text, description text, capacity integer,
  base_price numeric, nightly_price numeric, nights integer, total numeric, available integer
)
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE nights_i integer;
BEGIN
  IF _check_in IS NULL OR _check_out IS NULL OR _check_out <= _check_in THEN
    RAISE EXCEPTION 'Check-out must be after check-in';
  END IF;
  IF _check_in < CURRENT_DATE - 1 THEN RAISE EXCEPTION 'Check-in cannot be in the past'; END IF;
  IF _check_out - _check_in > 30 THEN RAISE EXCEPTION 'Maximum stay is 30 nights'; END IF;
  IF _check_in > CURRENT_DATE + 400 THEN RAISE EXCEPTION 'Bookings open up to 400 days ahead'; END IF;
  nights_i := _check_out - _check_in;

  RETURN QUERY
  WITH days AS (
    SELECT generate_series(_check_in, _check_out - 1, interval '1 day')::date AS d
  ),
  stock AS (
    SELECT rt.id, count(r.id)::int AS total_rooms
    FROM public.room_types rt
    LEFT JOIN public.rooms r ON r.room_type_id = rt.id AND r.status <> 'out_of_service'
    GROUP BY rt.id
  ),
  used AS (
    SELECT s.id AS rt_id, d.d,
      (SELECT count(*) FROM public.reservations res
        LEFT JOIN public.rooms rm ON rm.id = res.room_id
        WHERE coalesce(rm.room_type_id, res.room_type_id) = s.id
          AND res.status IN ('pending','confirmed','checked_in')
          AND res.check_in <= d.d AND res.check_out > d.d)::int AS booked,
      coalesce((SELECT max(o.blocked) FROM public.ota_inventory_overrides o
        WHERE o.room_type_id = s.id AND o.connection_id IS NULL AND o.for_date = d.d), 0)::int AS blocked,
      coalesce((SELECT bool_or(o.stop_sell) FROM public.ota_inventory_overrides o
        WHERE o.room_type_id = s.id AND o.connection_id IS NULL AND o.for_date = d.d), false) AS stop_sell
    FROM stock s CROSS JOIN days d
  ),
  per_type AS (
    SELECT u.rt_id,
      min(GREATEST(0, s.total_rooms - u.booked - u.blocked))::int AS avail,
      bool_or(u.stop_sell) AS stopped
    FROM used u JOIN stock s ON s.id = u.rt_id
    GROUP BY u.rt_id
  ),
  priced AS (
    SELECT d.rt_id, sum(public.effective_nightly_price(d.rt_id, d.d)) AS total_price,
           round(avg(public.effective_nightly_price(d.rt_id, d.d))) AS avg_price
    FROM (SELECT s.id AS rt_id, days.d FROM stock s CROSS JOIN days) d
    GROUP BY d.rt_id
  )
  SELECT rt.id, rt.name, rt.description, rt.capacity, rt.base_price,
         p.avg_price, nights_i, p.total_price,
         CASE WHEN pt.stopped THEN 0 ELSE pt.avail END
  FROM public.room_types rt
  JOIN per_type pt ON pt.rt_id = rt.id
  JOIN priced p ON p.rt_id = rt.id
  WHERE rt.capacity >= GREATEST(1, coalesce(_guests, 1))
  ORDER BY p.avg_price;
END; $$;

REVOKE ALL ON FUNCTION public.public_availability(date, date, integer) FROM PUBLIC;

GRANT EXECUTE ON FUNCTION public.public_availability(date, date, integer) TO anon, authenticated, service_role;

-- 6. Public direct booking creation
CREATE OR REPLACE FUNCTION public.create_direct_booking(
  _full_name text, _email text, _phone text, _room_type_id uuid,
  _check_in date, _check_out date, _adults integer DEFAULT 1,
  _children integer DEFAULT 0, _notes text DEFAULT NULL
) RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  avail record; g_id uuid; ref text; res_id uuid; nights integer;
BEGIN
  IF coalesce(btrim(_full_name), '') = '' THEN RAISE EXCEPTION 'Name is required'; END IF;
  IF coalesce(btrim(_email), '') = '' OR _email NOT LIKE '%@%.%' THEN RAISE EXCEPTION 'A valid email is required'; END IF;
  IF length(_full_name) > 120 OR length(_email) > 255 OR length(coalesce(_phone,'')) > 40
     OR length(coalesce(_notes,'')) > 500 THEN RAISE EXCEPTION 'Input too long'; END IF;
  IF coalesce(_adults,1) < 1 OR coalesce(_adults,1) > 10 OR coalesce(_children,0) < 0 OR coalesce(_children,0) > 10 THEN
    RAISE EXCEPTION 'Invalid guest count';
  END IF;

  PERFORM pg_advisory_xact_lock(hashtext(_room_type_id::text));

  SELECT * INTO avail FROM public.public_availability(_check_in, _check_out, _adults + _children)
   WHERE room_type_id = _room_type_id;
  IF avail IS NULL OR avail.available < 1 THEN
    RAISE EXCEPTION 'Those dates just sold out for this room type. Please pick different dates.';
  END IF;
  nights := _check_out - _check_in;

  SELECT id INTO g_id FROM public.guests WHERE lower(email) = lower(btrim(_email)) LIMIT 1;
  IF g_id IS NULL THEN
    INSERT INTO public.guests (full_name, email, phone)
    VALUES (btrim(_full_name), lower(btrim(_email)), nullif(btrim(coalesce(_phone,'')), ''))
    RETURNING id INTO g_id;
  END IF;

  ref := 'WEB-' || upper(substr(md5(random()::text || clock_timestamp()::text), 1, 8));

  INSERT INTO public.reservations (
    guest_id, room_type_id, check_in, check_out, status, total, notes,
    source, adults, children, booking_reference, booking_type
  ) VALUES (
    g_id, _room_type_id, _check_in, _check_out, 'confirmed', avail.total,
    nullif(btrim(coalesce(_notes,'')), ''), 'direct_web',
    coalesce(_adults,1), coalesce(_children,0), ref, 'individual'
  ) RETURNING id INTO res_id;

  PERFORM public.ota_hold_inventory(_room_type_id, _check_in, _check_out, 1);

  INSERT INTO public.audit_logs (action, entity_type, entity_id, metadata)
  VALUES ('booking.direct_web', 'reservation', res_id::text,
    jsonb_build_object('reference', ref, 'nights', nights, 'total', avail.total));

  RETURN jsonb_build_object(
    'ok', true, 'reference', ref, 'reservation_id', res_id,
    'nights', nights, 'total', avail.total, 'nightly', avail.nightly_price
  );
END; $$;

REVOKE ALL ON FUNCTION public.create_direct_booking(text, text, text, uuid, date, date, integer, integer, text) FROM PUBLIC;

GRANT EXECUTE ON FUNCTION public.create_direct_booking(text, text, text, uuid, date, date, integer, integer, text) TO anon, authenticated, service_role;

-- ==================== migrations/20260903050313_8e0d138b-1384-466a-9347-1ed6c32fdbba.sql ====================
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

-- ==================== migrations/20260904014651_c2e9a3ab-1bd1-4699-9401-25926796a1b8.sql ====================
CREATE TABLE public.folio_charges (
  id uuid NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  reservation_id uuid NOT NULL REFERENCES public.reservations(id) ON DELETE CASCADE,
  guest_id uuid REFERENCES public.guests(id) ON DELETE SET NULL,
  service_id uuid REFERENCES public.service_catalog(id) ON DELETE SET NULL,
  category text NOT NULL DEFAULT 'room',
  description text NOT NULL,
  hsn_sac text NOT NULL DEFAULT '996311',
  quantity numeric NOT NULL DEFAULT 1,
  unit_price numeric NOT NULL DEFAULT 0,
  rate numeric NOT NULL DEFAULT 12,
  amount numeric NOT NULL DEFAULT 0,
  charge_date date NOT NULL DEFAULT CURRENT_DATE,
  invoice_id uuid REFERENCES public.invoices(id) ON DELETE SET NULL,
  posted_by uuid REFERENCES auth.users(id),
  notes text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

GRANT SELECT, INSERT, UPDATE, DELETE ON public.folio_charges TO authenticated;

GRANT ALL ON public.folio_charges TO service_role;

ALTER TABLE public.folio_charges ENABLE ROW LEVEL SECURITY;

CREATE POLICY "folio read staff+" ON public.folio_charges FOR SELECT TO authenticated
  USING (public.has_min_role(auth.uid(), 'receptionist'::public.app_role));

CREATE POLICY "folio write staff+" ON public.folio_charges FOR INSERT TO authenticated
  WITH CHECK (public.has_min_role(auth.uid(), 'receptionist'::public.app_role));

CREATE POLICY "folio update staff+" ON public.folio_charges FOR UPDATE TO authenticated
  USING (public.has_min_role(auth.uid(), 'receptionist'::public.app_role));

CREATE POLICY "folio delete manager+" ON public.folio_charges FOR DELETE TO authenticated
  USING (public.has_min_role(auth.uid(), 'general_manager'::public.app_role));

CREATE INDEX idx_folio_charges_reservation ON public.folio_charges(reservation_id);

CREATE INDEX idx_folio_charges_invoice ON public.folio_charges(invoice_id);

CREATE TRIGGER t_folio_updated BEFORE UPDATE ON public.folio_charges
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

ALTER TABLE public.payments ADD COLUMN IF NOT EXISTS notes text;

CREATE POLICY "payments settle receptionist+" ON public.payments FOR UPDATE TO authenticated
  USING (public.has_min_role(auth.uid(), 'receptionist'::public.app_role))
  WITH CHECK (public.has_min_role(auth.uid(), 'receptionist'::public.app_role));
