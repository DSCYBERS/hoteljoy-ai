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