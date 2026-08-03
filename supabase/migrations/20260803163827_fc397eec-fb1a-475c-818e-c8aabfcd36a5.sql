-- 1. Restrict overly broad SELECT policies to staff roles
DROP POLICY IF EXISTS "guests_read" ON public.guests;
CREATE POLICY "guests_read_staff" ON public.guests FOR SELECT TO authenticated
  USING (public.has_min_role(auth.uid(), 'receptionist'::public.app_role));

DROP POLICY IF EXISTS "res_read" ON public.reservations;
CREATE POLICY "res_read_staff" ON public.reservations FOR SELECT TO authenticated
  USING (public.has_min_role(auth.uid(), 'receptionist'::public.app_role));

DROP POLICY IF EXISTS "auth reads lines" ON public.invoice_lines;
CREATE POLICY "invoice_lines_read_staff" ON public.invoice_lines FOR SELECT TO authenticated
  USING (public.has_min_role(auth.uid(), 'receptionist'::public.app_role));

DROP POLICY IF EXISTS "auth reads versions" ON public.invoice_versions;
CREATE POLICY "invoice_versions_read_staff" ON public.invoice_versions FOR SELECT TO authenticated
  USING (public.has_min_role(auth.uid(), 'receptionist'::public.app_role));

DROP POLICY IF EXISTS "auth reads seq" ON public.invoice_sequences;
CREATE POLICY "invoice_sequences_read_staff" ON public.invoice_sequences FOR SELECT TO authenticated
  USING (public.has_min_role(auth.uid(), 'accountant'::public.app_role));

DROP POLICY IF EXISTS "hk read all staff" ON public.housekeeping_tasks;
CREATE POLICY "hk_read_staff" ON public.housekeeping_tasks FOR SELECT TO authenticated
  USING (public.has_min_role(auth.uid(), 'housekeeping'::public.app_role));

DROP POLICY IF EXISTS "laundry read all" ON public.laundry_items;
CREATE POLICY "laundry_read_staff" ON public.laundry_items FOR SELECT TO authenticated
  USING (public.has_min_role(auth.uid(), 'housekeeping'::public.app_role));

DROP POLICY IF EXISTS "lf read all" ON public.lost_and_found;
CREATE POLICY "lf_read_staff" ON public.lost_and_found FOR SELECT TO authenticated
  USING (public.has_min_role(auth.uid(), 'housekeeping'::public.app_role));

DROP POLICY IF EXISTS "mt read all" ON public.maintenance_tickets;
CREATE POLICY "mt_read_staff" ON public.maintenance_tickets FOR SELECT TO authenticated
  USING (public.has_min_role(auth.uid(), 'housekeeping'::public.app_role));

DROP POLICY IF EXISTS "ro read all" ON public.restaurant_orders;
CREATE POLICY "ro_read_staff" ON public.restaurant_orders FOR SELECT TO authenticated
  USING (public.has_min_role(auth.uid(), 'housekeeping'::public.app_role));

DROP POLICY IF EXISTS "room_read" ON public.rooms;
CREATE POLICY "room_read_staff" ON public.rooms FOR SELECT TO authenticated
  USING (public.has_min_role(auth.uid(), 'housekeeping'::public.app_role));

-- 2. Fix mutable search_path
CREATE OR REPLACE FUNCTION public.set_updated_at()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = public
AS $function$
BEGIN NEW.updated_at = now(); RETURN NEW; END; $function$;

-- 3. Guard invoice numbering (SECURITY DEFINER, callable by signed-in users)
CREATE OR REPLACE FUNCTION public.next_invoice_number(_fy text, _prefix text)
RETURNS text
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $function$
DECLARE n integer;
BEGIN
  IF NOT public.has_min_role(auth.uid(), 'receptionist'::public.app_role) THEN
    RAISE EXCEPTION 'insufficient privileges';
  END IF;
  INSERT INTO public.invoice_sequences(financial_year, last_number) VALUES (_fy, 1)
  ON CONFLICT (financial_year) DO UPDATE SET last_number = public.invoice_sequences.last_number + 1
  RETURNING last_number INTO n;
  RETURN _prefix || '/' || _fy || '/' || lpad(n::text, 5, '0');
END; $function$;

-- 4. Revoke EXECUTE on SECURITY DEFINER functions that must not be publicly callable
REVOKE ALL ON FUNCTION public.handle_new_user() FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.audit_role_change() FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.set_updated_at() FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.signup_is_open() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.signup_is_open() TO service_role;

REVOKE ALL ON FUNCTION public.next_invoice_number(text, text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.next_invoice_number(text, text) TO authenticated, service_role;

-- Role helpers are required by RLS policies for signed-in users only
REVOKE ALL ON FUNCTION public.has_role(uuid, public.app_role) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.has_min_role(uuid, public.app_role) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.max_role(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.has_role(uuid, public.app_role) TO authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.has_min_role(uuid, public.app_role) TO authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.max_role(uuid) TO authenticated, service_role;