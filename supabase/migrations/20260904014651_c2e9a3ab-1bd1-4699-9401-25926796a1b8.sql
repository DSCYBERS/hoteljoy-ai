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