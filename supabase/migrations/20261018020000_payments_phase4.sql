-- =========== PHASE 4: PAYMENTS ===========
-- Payment gateway integration: payment orders, immutable event log, refunds.
-- All monetary amounts are stored in integer paise. Currency is explicit (ISO 4217).

-- =========== PAYMENT ORDERS ===========
CREATE TABLE IF NOT EXISTS public.payment_orders (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  reservation_id uuid REFERENCES public.reservations(id) ON DELETE SET NULL,
  guest_id uuid,
  amount_paise bigint NOT NULL CHECK (amount_paise >= 0),
  currency text NOT NULL DEFAULT 'INR' CHECK (currency ~ '^[A-Z]{3}$'),
  status text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending','authorized','captured','failed','refunded','partially_refunded','voided')),
  gateway text NOT NULL DEFAULT 'sandbox' CHECK (gateway IN ('sandbox','razorpay','stripe')),
  gateway_reference text UNIQUE,
  idempotency_key text UNIQUE,
  metadata jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.payment_orders TO authenticated;
GRANT ALL ON public.payment_orders TO service_role;
ALTER TABLE public.payment_orders ENABLE ROW LEVEL SECURITY;
CREATE POLICY "payment_orders read own" ON public.payment_orders FOR SELECT TO authenticated
  USING (guest_id = auth.uid() OR EXISTS (
    SELECT 1 FROM public.reservations r WHERE r.id = payment_orders.reservation_id AND r.guest_id = auth.uid()
  ));
CREATE POLICY "payment_orders write staff" ON public.payment_orders FOR ALL TO authenticated
  USING (public.has_min_role(auth.uid(), 'receptionist'::public.app_role))
  WITH CHECK (public.has_min_role(auth.uid(), 'receptionist'::public.app_role));
CREATE INDEX IF NOT EXISTS idx_payment_orders_reservation ON public.payment_orders(reservation_id);
CREATE INDEX IF NOT EXISTS idx_payment_orders_status ON public.payment_orders(status);
CREATE INDEX IF NOT EXISTS idx_payment_orders_gateway_ref ON public.payment_orders(gateway_reference);
CREATE INDEX IF NOT EXISTS idx_payment_orders_idempotency ON public.payment_orders(idempotency_key);
CREATE TRIGGER t_payment_orders_updated BEFORE UPDATE ON public.payment_orders FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- =========== PAYMENT EVENTS ===========
-- Immutable, append-only webhook/event history. Idempotency key prevents double-processing.
CREATE TABLE IF NOT EXISTS public.payment_events (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  payment_order_id uuid NOT NULL REFERENCES public.payment_orders(id) ON DELETE CASCADE,
  gateway text NOT NULL,
  event_type text NOT NULL,
  gateway_event_id text NOT NULL,
  idempotency_key text NOT NULL,
  received_at timestamptz NOT NULL DEFAULT now(),
  payload jsonb NOT NULL DEFAULT '{}'::jsonb,
  signature_valid boolean NOT NULL DEFAULT false,
  processed boolean NOT NULL DEFAULT false,
  processing_error text
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.payment_events TO authenticated;
GRANT ALL ON public.payment_events TO service_role;
ALTER TABLE public.payment_events ENABLE ROW LEVEL SECURITY;
CREATE POLICY "payment_events read own" ON public.payment_events FOR SELECT TO authenticated
  USING (EXISTS (
    SELECT 1 FROM public.payment_orders po WHERE po.id = payment_events.payment_order_id
      AND (po.guest_id = auth.uid() OR EXISTS (
        SELECT 1 FROM public.reservations r WHERE r.id = po.reservation_id AND r.guest_id = auth.uid()
      ))
  ));
CREATE POLICY "payment_events write staff" ON public.payment_events FOR ALL TO authenticated
  USING (public.has_min_role(auth.uid(), 'receptionist'::public.app_role))
  WITH CHECK (public.has_min_role(auth.uid(), 'receptionist'::public.app_role));
CREATE UNIQUE INDEX IF NOT EXISTS idx_payment_events_idempotency ON public.payment_events(idempotency_key);
CREATE INDEX IF NOT EXISTS idx_payment_events_order ON public.payment_events(payment_order_id);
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

COMMENT ON TABLE public.payment_orders IS 'MOCKED gateway integration in sandbox mode. Do not use for real money until a live gateway adapter is implemented.';
COMMENT ON TABLE public.payment_events IS 'Immutable webhook/event history for payment orders.';
COMMENT ON TABLE public.refunds IS 'Refund records for captured payments.';
