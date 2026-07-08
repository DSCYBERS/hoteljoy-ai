
-- Companies
CREATE TABLE public.companies (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  gstin text,
  pan text,
  address text,
  billing_address text,
  city text,
  state text,
  state_code text,
  pincode text,
  contact_name text,
  email text,
  phone text,
  payment_terms_days integer NOT NULL DEFAULT 30,
  credit_limit numeric(14,2) NOT NULL DEFAULT 0,
  notes text,
  active boolean NOT NULL DEFAULT true,
  created_by uuid,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.companies TO authenticated;
GRANT ALL ON public.companies TO service_role;
ALTER TABLE public.companies ENABLE ROW LEVEL SECURITY;
CREATE POLICY "staff read companies" ON public.companies FOR SELECT TO authenticated
  USING (public.has_min_role(auth.uid(),'receptionist'::public.app_role));
CREATE POLICY "accountant+ write companies" ON public.companies FOR ALL TO authenticated
  USING (public.has_min_role(auth.uid(),'accountant'::public.app_role))
  WITH CHECK (public.has_min_role(auth.uid(),'accountant'::public.app_role));
CREATE TRIGGER trg_companies_updated BEFORE UPDATE ON public.companies FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- Company contacts
CREATE TABLE public.company_contacts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id uuid NOT NULL REFERENCES public.companies(id) ON DELETE CASCADE,
  employee_id text,
  full_name text NOT NULL,
  email text,
  phone text,
  department text,
  cost_center text,
  designation text,
  active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.company_contacts TO authenticated;
GRANT ALL ON public.company_contacts TO service_role;
ALTER TABLE public.company_contacts ENABLE ROW LEVEL SECURITY;
CREATE POLICY "staff read contacts" ON public.company_contacts FOR SELECT TO authenticated
  USING (public.has_min_role(auth.uid(),'receptionist'::public.app_role));
CREATE POLICY "accountant+ write contacts" ON public.company_contacts FOR ALL TO authenticated
  USING (public.has_min_role(auth.uid(),'accountant'::public.app_role))
  WITH CHECK (public.has_min_role(auth.uid(),'accountant'::public.app_role));
CREATE INDEX company_contacts_company_id_idx ON public.company_contacts(company_id);
CREATE TRIGGER trg_company_contacts_updated BEFORE UPDATE ON public.company_contacts FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- Corporate statements
CREATE TABLE public.corporate_statements (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id uuid NOT NULL REFERENCES public.companies(id) ON DELETE CASCADE,
  period_start date NOT NULL,
  period_end date NOT NULL,
  invoice_count integer NOT NULL DEFAULT 0,
  taxable_amount numeric(14,2) NOT NULL DEFAULT 0,
  tax_amount numeric(14,2) NOT NULL DEFAULT 0,
  total numeric(14,2) NOT NULL DEFAULT 0,
  outstanding numeric(14,2) NOT NULL DEFAULT 0,
  pdf_url text,
  status text NOT NULL DEFAULT 'draft',
  generated_by uuid,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (company_id, period_start, period_end)
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.corporate_statements TO authenticated;
GRANT ALL ON public.corporate_statements TO service_role;
ALTER TABLE public.corporate_statements ENABLE ROW LEVEL SECURITY;
CREATE POLICY "staff read statements" ON public.corporate_statements FOR SELECT TO authenticated
  USING (public.has_min_role(auth.uid(),'receptionist'::public.app_role));
CREATE POLICY "accountant+ write statements" ON public.corporate_statements FOR ALL TO authenticated
  USING (public.has_min_role(auth.uid(),'accountant'::public.app_role))
  WITH CHECK (public.has_min_role(auth.uid(),'accountant'::public.app_role));
CREATE TRIGGER trg_statements_updated BEFORE UPDATE ON public.corporate_statements FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- Extend reservations
ALTER TABLE public.reservations
  ADD COLUMN IF NOT EXISTS booking_type text NOT NULL DEFAULT 'individual',
  ADD COLUMN IF NOT EXISTS company_id uuid REFERENCES public.companies(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS employee_id text,
  ADD COLUMN IF NOT EXISTS employee_name text,
  ADD COLUMN IF NOT EXISTS department text,
  ADD COLUMN IF NOT EXISTS cost_center text,
  ADD COLUMN IF NOT EXISTS po_number text,
  ADD COLUMN IF NOT EXISTS billing_instructions text;
CREATE INDEX IF NOT EXISTS reservations_company_id_idx ON public.reservations(company_id);

-- Extend invoices
ALTER TABLE public.invoices
  ADD COLUMN IF NOT EXISTS company_id uuid REFERENCES public.companies(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS statement_id uuid REFERENCES public.corporate_statements(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS due_date date;
CREATE INDEX IF NOT EXISTS invoices_company_id_idx ON public.invoices(company_id);
CREATE INDEX IF NOT EXISTS invoices_statement_id_idx ON public.invoices(statement_id);

-- Notifications
CREATE TABLE public.notifications (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL,
  type text NOT NULL,
  title text NOT NULL,
  body text,
  entity_type text,
  entity_id text,
  metadata jsonb NOT NULL DEFAULT '{}'::jsonb,
  read_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.notifications TO authenticated;
GRANT ALL ON public.notifications TO service_role;
ALTER TABLE public.notifications ENABLE ROW LEVEL SECURITY;
CREATE POLICY "read own notifications" ON public.notifications FOR SELECT TO authenticated
  USING (user_id = auth.uid());
CREATE POLICY "update own notifications" ON public.notifications FOR UPDATE TO authenticated
  USING (user_id = auth.uid()) WITH CHECK (user_id = auth.uid());
CREATE POLICY "manager+ insert notifications" ON public.notifications FOR INSERT TO authenticated
  WITH CHECK (public.has_min_role(auth.uid(),'general_manager'::public.app_role) OR user_id = auth.uid());
CREATE INDEX notifications_user_idx ON public.notifications(user_id, read_at, created_at DESC);
