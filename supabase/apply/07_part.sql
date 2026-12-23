-- AI Hotel OS schema — part 7 of 7
-- Paste this file into the Supabase SQL Editor and Run. Run parts in order.
set statement_timeout = '900s';

CREATE INDEX IF NOT EXISTS idx_payment_events_gateway_event ON public.payment_events(gateway_event_id);

CREATE INDEX IF NOT EXISTS idx_payment_events_processed ON public.payment_events(processed);

-- =========== REFUNDS ===========
CREATE TABLE IF NOT EXISTS public.refunds (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  payment_order_id uuid NOT NULL REFERENCES public.payment_orders(id) ON DELETE SET NULL,
  amount_paise bigint NOT NULL CHECK (amount_paise > 0),
  currency text NOT NULL DEFAULT 'INR' CHECK (currency ~ '^[A-Z]{3}$'),
  status text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending','succeeded','failed','reversed')),
  gateway_reference text UNIQUE,
  idempotency_key text UNIQUE,
  reason text,
  metadata jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

GRANT SELECT, INSERT, UPDATE, DELETE ON public.refunds TO authenticated;

GRANT ALL ON public.refunds TO service_role;

ALTER TABLE public.refunds ENABLE ROW LEVEL SECURITY;

CREATE POLICY "refunds read own" ON public.refunds FOR SELECT TO authenticated
  USING (EXISTS (
    SELECT 1 FROM public.payment_orders po WHERE po.id = refunds.payment_order_id
      AND (po.guest_id = auth.uid() OR EXISTS (
        SELECT 1 FROM public.reservations r WHERE r.id = po.reservation_id AND r.guest_id = auth.uid()
      ))
  ));

CREATE POLICY "refunds write staff" ON public.refunds FOR ALL TO authenticated
  USING (public.has_min_role(auth.uid(), 'receptionist'::public.app_role))
  WITH CHECK (public.has_min_role(auth.uid(), 'receptionist'::public.app_role));

CREATE INDEX IF NOT EXISTS idx_refunds_order ON public.refunds(payment_order_id);

CREATE INDEX IF NOT EXISTS idx_refunds_status ON public.refunds(status);

CREATE INDEX IF NOT EXISTS idx_refunds_gateway_ref ON public.refunds(gateway_reference);

CREATE INDEX IF NOT EXISTS idx_refunds_idempotency ON public.refunds(idempotency_key);

CREATE TRIGGER t_refunds_updated BEFORE UPDATE ON public.refunds FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- =========== HELPER: capture paise from decimal amount ===========
CREATE OR REPLACE FUNCTION public.amount_to_paise(amount numeric, currency text)
RETURNS bigint LANGUAGE sql IMMUTABLE AS $$
  SELECT round((amount::numeric * 100)::numeric)::bigint;
$$;

COMMENT ON TABLE public.payment_orders IS 'Payment gateway orders (sandbox, razorpay, stripe). All amounts in integer paise.';

COMMENT ON TABLE public.payment_events IS 'Immutable webhook/event history for payment orders.';

COMMENT ON TABLE public.refunds IS 'Refund records for captured payments.';

-- ==================== migrations/20261018030000_payment_gateway_credentials.sql ====================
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

-- ==================== migrations/20261113000000_guest_documents_bucket.sql ====================
-- Private storage bucket for guest ID documents used by the guest form.
-- Policies for this bucket already exist in
-- 20260809134026_dbd979d9-fa90-458d-942e-b5f22d56b438.sql.
INSERT INTO storage.buckets (id, name, public)
VALUES ('guest-documents', 'guest-documents', false)
ON CONFLICT (id) DO NOTHING;

-- ==================== migrations/20261114090000_ota_realtime_perf.sql ====================
-- OTA channel manager: live updates via Supabase Realtime + indexes for the
-- hot paths that grow with the channel ledger. Idempotent — safe to re-run.

-- 1) Indexes the control centre needs as the ledger grows.
--    (connection/created_at, jobs queue and parity already have indexes.)
CREATE INDEX IF NOT EXISTS idx_ota_res_dates ON public.ota_reservations (check_in, check_out);

CREATE INDEX IF NOT EXISTS idx_ota_events_created ON public.ota_sync_events (created_at DESC);

CREATE INDEX IF NOT EXISTS idx_ota_room_mappings_conn ON public.ota_room_mappings (connection_id);

CREATE INDEX IF NOT EXISTS idx_ota_rate_plan_mappings_conn ON public.ota_rate_plan_mappings (connection_id);

CREATE INDEX IF NOT EXISTS idx_ota_rate_rules_active ON public.ota_rate_rules (active, priority DESC);

CREATE INDEX IF NOT EXISTS idx_ota_inv_overrides_type_date ON public.ota_inventory_overrides (room_type_id, for_date);

-- 2) Publish the live tables so the UI can subscribe instead of polling.
--    Postgres change events still respect RLS: a user only receives rows their
--    SELECT policies allow (OTA screens are manager+).
DO $$
DECLARE
  t text;
BEGIN
  IF EXISTS (SELECT 1 FROM pg_publication WHERE pubname = 'supabase_realtime') THEN
    FOREACH t IN ARRAY ARRAY[
      'ota_connections',
      'ota_sync_events',
      'ota_sync_jobs',
      'ota_reservations',
      'ota_booking_conflicts'
    ]
    LOOP
      BEGIN
        EXECUTE format('ALTER PUBLICATION supabase_realtime ADD TABLE public.%I', t);
      -- Never let realtime publishing break the deploy: already-published
      -- tables, FOR ALL TABLES publications and missing tables all end here.
      EXCEPTION WHEN OTHERS THEN NULL;
      END;
    END LOOP;
  END IF;
END $$;
