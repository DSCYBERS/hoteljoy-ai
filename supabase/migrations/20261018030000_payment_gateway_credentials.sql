-- =========== PHASE 4: PAYMENTS (PRODUCTION CREDENTIALS) ===========
-- Encrypted payment gateway credential storage.
-- Credentials are encrypted at rest using PAYMENT_CREDENTIAL_KEY (AES-256-GCM)
-- and never logged or returned in plaintext (only a trailing-hint is exposed).

CREATE TABLE IF NOT EXISTS public.payment_gateway_credentials (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  property_id uuid,
  gateway text NOT NULL DEFAULT 'razorpay' CHECK (gateway IN ('razorpay','stripe')),
  label text NOT NULL DEFAULT 'Gateway credentials',
  environment text NOT NULL DEFAULT 'test' CHECK (environment IN ('test','live')),
  credentials_ciphertext text NOT NULL,
  credential_hint text NOT NULL, -- e.g. "rzr_test_••••4f2a" or "sk_test_••••4f2a"
  is_active boolean NOT NULL DEFAULT true,
  created_by uuid REFERENCES auth.users(id),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.payment_gateway_credentials TO authenticated;
GRANT ALL ON public.payment_gateway_credentials TO service_role;
ALTER TABLE public.payment_gateway_credentials ENABLE ROW LEVEL SECURITY;
CREATE POLICY "pgc read staff" ON public.payment_gateway_credentials FOR SELECT TO authenticated
  USING (public.has_min_role(auth.uid(), 'accountant'::public.app_role));
CREATE POLICY "pgc write manager+" ON public.payment_gateway_credentials FOR ALL TO authenticated
  USING (public.has_min_role(auth.uid(), 'general_manager'::public.app_role))
  WITH CHECK (public.has_min_role(auth.uid(), 'general_manager'::public.app_role));
CREATE UNIQUE INDEX IF NOT EXISTS idx_payment_gateway_credentials_active
  ON public.payment_gateway_credentials(gateway, environment)
  WHERE (is_active = true);
CREATE INDEX IF NOT EXISTS idx_payment_gateway_credentials_property ON public.payment_gateway_credentials(property_id);
CREATE TRIGGER t_payment_gateway_credentials_updated BEFORE UPDATE ON public.payment_gateway_credentials FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

COMMENT ON TABLE public.payment_gateway_credentials IS 'Encrypted payment gateway credentials (test/live). Plaintext secrets are never stored or returned.';
