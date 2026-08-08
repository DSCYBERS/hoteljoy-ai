-- 1. property-level override rows must upsert (NULL connection_id was treated as distinct)
ALTER TABLE public.ota_inventory_overrides
  DROP CONSTRAINT IF EXISTS ota_inventory_overrides_room_type_id_connection_id_for_date_key;
DROP INDEX IF EXISTS public.ota_inventory_overrides_room_type_id_connection_id_for_date_key;
CREATE UNIQUE INDEX ota_inventory_overrides_room_type_id_connection_id_for_date_key
  ON public.ota_inventory_overrides (room_type_id, connection_id, for_date) NULLS NOT DISTINCT;

-- 2. new job kind
ALTER TYPE public.ota_job_kind ADD VALUE IF NOT EXISTS 'check_rate_parity';

-- 3. conflicts
CREATE TABLE IF NOT EXISTS public.ota_booking_conflicts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  connection_id uuid REFERENCES public.ota_connections(id) ON DELETE SET NULL,
  ota_reservation_id uuid REFERENCES public.ota_reservations(id) ON DELETE SET NULL,
  reservation_id uuid REFERENCES public.reservations(id) ON DELETE SET NULL,
  room_type_id uuid REFERENCES public.room_types(id) ON DELETE SET NULL,
  external_booking_id text,
  guest_name text,
  check_in date,
  check_out date,
  kind text NOT NULL DEFAULT 'overbooking',
  status text NOT NULL DEFAULT 'open',
  conflict_dates date[] NOT NULL DEFAULT '{}',
  offered_room_id uuid REFERENCES public.rooms(id) ON DELETE SET NULL,
  auto_action text,
  resolution text,
  metadata jsonb NOT NULL DEFAULT '{}'::jsonb,
  resolved_by uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  resolved_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE ON public.ota_booking_conflicts TO authenticated;
GRANT ALL ON public.ota_booking_conflicts TO service_role;
ALTER TABLE public.ota_booking_conflicts ENABLE ROW LEVEL SECURITY;
CREATE POLICY "conflicts_read_manager" ON public.ota_booking_conflicts
  FOR SELECT TO authenticated USING (public.has_min_role(auth.uid(), 'general_manager'::public.app_role));
CREATE POLICY "conflicts_write_manager" ON public.ota_booking_conflicts
  FOR ALL TO authenticated
  USING (public.has_min_role(auth.uid(), 'general_manager'::public.app_role))
  WITH CHECK (public.has_min_role(auth.uid(), 'general_manager'::public.app_role));
CREATE INDEX idx_ota_conflicts_status ON public.ota_booking_conflicts (status, created_at DESC);
CREATE TRIGGER t_ota_conflicts_updated BEFORE UPDATE ON public.ota_booking_conflicts
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- 4. rate parity
CREATE TABLE IF NOT EXISTS public.ota_rate_parity_checks (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  connection_id uuid NOT NULL REFERENCES public.ota_connections(id) ON DELETE CASCADE,
  room_type_id uuid REFERENCES public.room_types(id) ON DELETE SET NULL,
  external_room_code text,
  for_date date NOT NULL,
  published_price numeric NOT NULL DEFAULT 0,
  channel_price numeric,
  delta numeric NOT NULL DEFAULT 0,
  delta_pct numeric NOT NULL DEFAULT 0,
  status text NOT NULL DEFAULT 'ok',
  note text,
  checked_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT ON public.ota_rate_parity_checks TO authenticated;
GRANT ALL ON public.ota_rate_parity_checks TO service_role;
ALTER TABLE public.ota_rate_parity_checks ENABLE ROW LEVEL SECURITY;
CREATE POLICY "parity_read_manager" ON public.ota_rate_parity_checks
  FOR SELECT TO authenticated USING (public.has_min_role(auth.uid(), 'general_manager'::public.app_role));
CREATE INDEX idx_ota_parity_conn ON public.ota_rate_parity_checks (connection_id, checked_at DESC);
CREATE INDEX idx_ota_parity_status ON public.ota_rate_parity_checks (status, for_date);

-- 5. atomic availability hold / release
CREATE OR REPLACE FUNCTION public.ota_hold_inventory(
  _room_type_id uuid, _check_in date, _check_out date, _rooms integer DEFAULT 1
) RETURNS jsonb
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE d date; base integer; cap integer; bad date[] := '{}';
BEGIN
  IF _room_type_id IS NULL OR _check_in IS NULL OR _check_out IS NULL THEN
    RETURN jsonb_build_object('ok', true, 'skipped', true);
  END IF;
  PERFORM pg_advisory_xact_lock(hashtext(_room_type_id::text));
  SELECT count(*) INTO base FROM public.rooms
    WHERE room_type_id = _room_type_id AND status <> 'out_of_service';
  d := _check_in;
  WHILE d < _check_out LOOP
    SELECT COALESCE(available, base) - COALESCE(blocked, 0) INTO cap
      FROM public.ota_inventory_overrides
      WHERE room_type_id = _room_type_id AND connection_id IS NULL AND for_date = d;
    IF cap IS NULL THEN cap := base; END IF;
    IF cap < _rooms THEN bad := bad || d; END IF;
    d := d + 1;
  END LOOP;
  IF array_length(bad, 1) > 0 THEN
    RETURN jsonb_build_object('ok', false, 'base', base, 'conflict_dates', to_jsonb(bad));
  END IF;
  d := _check_in;
  WHILE d < _check_out LOOP
    INSERT INTO public.ota_inventory_overrides (room_type_id, connection_id, for_date, blocked, note)
    VALUES (_room_type_id, NULL, d, _rooms, 'auto: channel booking hold')
    ON CONFLICT (room_type_id, connection_id, for_date)
    DO UPDATE SET blocked = public.ota_inventory_overrides.blocked + _rooms, published_at = NULL;
    d := d + 1;
  END LOOP;
  RETURN jsonb_build_object('ok', true, 'base', base);
END $$;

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