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