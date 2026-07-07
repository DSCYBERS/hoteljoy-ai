
-- ============ HOTEL SETTINGS ============
CREATE TABLE public.hotel_settings (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  legal_name text NOT NULL DEFAULT '',
  gstin text,
  pan text,
  address text NOT NULL DEFAULT '',
  state text NOT NULL DEFAULT '',
  state_code text NOT NULL DEFAULT '',
  city text,
  pincode text,
  phone text,
  email text,
  sac_code text NOT NULL DEFAULT '996311',
  invoice_prefix text NOT NULL DEFAULT 'INV',
  terms text,
  upi_id text,
  singleton boolean NOT NULL DEFAULT true UNIQUE,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT ON public.hotel_settings TO authenticated;
GRANT ALL ON public.hotel_settings TO service_role;
ALTER TABLE public.hotel_settings ENABLE ROW LEVEL SECURITY;
CREATE POLICY "any auth reads settings" ON public.hotel_settings FOR SELECT TO authenticated USING (true);
CREATE POLICY "owners write settings" ON public.hotel_settings FOR ALL TO authenticated
  USING (public.has_min_role(auth.uid(),'hotel_owner')) WITH CHECK (public.has_min_role(auth.uid(),'hotel_owner'));
CREATE TRIGGER trg_hotel_settings_updated BEFORE UPDATE ON public.hotel_settings
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

INSERT INTO public.hotel_settings (legal_name, address, state, state_code) VALUES ('My Hotel', '', 'Karnataka', '29');

-- ============ SERVICE CATALOG ============
CREATE TYPE public.service_category AS ENUM ('room','restaurant','laundry','spa','banquet','conference','minibar','other');

CREATE TABLE public.service_catalog (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  category public.service_category NOT NULL DEFAULT 'other',
  sac_hsn text NOT NULL DEFAULT '996311',
  default_rate numeric(5,2) NOT NULL DEFAULT 18,
  default_price numeric(12,2) NOT NULL DEFAULT 0,
  active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.service_catalog TO authenticated;
GRANT ALL ON public.service_catalog TO service_role;
ALTER TABLE public.service_catalog ENABLE ROW LEVEL SECURITY;
CREATE POLICY "auth reads services" ON public.service_catalog FOR SELECT TO authenticated USING (true);
CREATE POLICY "managers write services" ON public.service_catalog FOR ALL TO authenticated
  USING (public.has_min_role(auth.uid(),'general_manager')) WITH CHECK (public.has_min_role(auth.uid(),'general_manager'));
CREATE TRIGGER trg_service_catalog_updated BEFORE UPDATE ON public.service_catalog
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

INSERT INTO public.service_catalog (name, category, sac_hsn, default_rate) VALUES
 ('Room - Standard','room','996311',12),
 ('Room - Premium (>7500)','room','996311',18),
 ('Restaurant F&B','restaurant','996331',5),
 ('Laundry','laundry','999712',18),
 ('Spa','spa','999722',18),
 ('Banquet Hall','banquet','996334',18),
 ('Conference Hall','conference','996334',18),
 ('Mini Bar','minibar','996311',18);

-- ============ EXTEND INVOICES ============
ALTER TABLE public.invoices
  ADD COLUMN financial_year text,
  ADD COLUMN place_of_supply text,
  ADD COLUMN place_of_supply_code text,
  ADD COLUMN is_interstate boolean NOT NULL DEFAULT false,
  ADD COLUMN taxable_amount numeric(12,2) NOT NULL DEFAULT 0,
  ADD COLUMN cgst numeric(12,2) NOT NULL DEFAULT 0,
  ADD COLUMN sgst numeric(12,2) NOT NULL DEFAULT 0,
  ADD COLUMN igst numeric(12,2) NOT NULL DEFAULT 0,
  ADD COLUMN service_charge numeric(12,2) NOT NULL DEFAULT 0,
  ADD COLUMN qr_payload text,
  ADD COLUMN bill_to_type text NOT NULL DEFAULT 'guest',
  ADD COLUMN bill_to_name text,
  ADD COLUMN bill_to_gstin text,
  ADD COLUMN bill_to_address text,
  ADD COLUMN status text NOT NULL DEFAULT 'issued',
  ADD COLUMN version integer NOT NULL DEFAULT 1,
  ADD COLUMN notes text;

-- ============ INVOICE LINES ============
CREATE TABLE public.invoice_lines (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  invoice_id uuid NOT NULL REFERENCES public.invoices(id) ON DELETE CASCADE,
  service_id uuid REFERENCES public.service_catalog(id) ON DELETE SET NULL,
  description text NOT NULL,
  hsn_sac text NOT NULL DEFAULT '996311',
  quantity numeric(10,2) NOT NULL DEFAULT 1,
  unit_price numeric(12,2) NOT NULL DEFAULT 0,
  discount numeric(12,2) NOT NULL DEFAULT 0,
  taxable numeric(12,2) NOT NULL DEFAULT 0,
  rate numeric(5,2) NOT NULL DEFAULT 0,
  cgst numeric(12,2) NOT NULL DEFAULT 0,
  sgst numeric(12,2) NOT NULL DEFAULT 0,
  igst numeric(12,2) NOT NULL DEFAULT 0,
  total numeric(12,2) NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX idx_invoice_lines_invoice ON public.invoice_lines(invoice_id);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.invoice_lines TO authenticated;
GRANT ALL ON public.invoice_lines TO service_role;
ALTER TABLE public.invoice_lines ENABLE ROW LEVEL SECURITY;
CREATE POLICY "auth reads lines" ON public.invoice_lines FOR SELECT TO authenticated USING (true);
CREATE POLICY "receptionist+ writes lines" ON public.invoice_lines FOR ALL TO authenticated
  USING (public.has_min_role(auth.uid(),'receptionist')) WITH CHECK (public.has_min_role(auth.uid(),'receptionist'));

-- ============ INVOICE VERSIONS ============
CREATE TABLE public.invoice_versions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  invoice_id uuid NOT NULL REFERENCES public.invoices(id) ON DELETE CASCADE,
  version integer NOT NULL,
  snapshot jsonb NOT NULL,
  action text NOT NULL DEFAULT 'create',
  actor_id uuid,
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT ON public.invoice_versions TO authenticated;
GRANT ALL ON public.invoice_versions TO service_role;
ALTER TABLE public.invoice_versions ENABLE ROW LEVEL SECURITY;
CREATE POLICY "auth reads versions" ON public.invoice_versions FOR SELECT TO authenticated USING (true);
CREATE POLICY "receptionist+ inserts versions" ON public.invoice_versions FOR INSERT TO authenticated
  WITH CHECK (public.has_min_role(auth.uid(),'receptionist'));

-- ============ INVOICE NUMBER SEQUENCE ============
CREATE TABLE public.invoice_sequences (
  financial_year text PRIMARY KEY,
  last_number integer NOT NULL DEFAULT 0
);
GRANT SELECT ON public.invoice_sequences TO authenticated;
GRANT ALL ON public.invoice_sequences TO service_role;
ALTER TABLE public.invoice_sequences ENABLE ROW LEVEL SECURITY;
CREATE POLICY "auth reads seq" ON public.invoice_sequences FOR SELECT TO authenticated USING (true);

CREATE OR REPLACE FUNCTION public.next_invoice_number(_fy text, _prefix text)
RETURNS text
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE n integer;
BEGIN
  INSERT INTO public.invoice_sequences(financial_year, last_number) VALUES (_fy, 1)
  ON CONFLICT (financial_year) DO UPDATE SET last_number = public.invoice_sequences.last_number + 1
  RETURNING last_number INTO n;
  RETURN _prefix || '/' || _fy || '/' || lpad(n::text, 5, '0');
END; $$;
