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