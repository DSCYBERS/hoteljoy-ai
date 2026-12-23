-- Full OTA Infrastructure Tables in Neon PostgreSQL

ALTER TABLE public.ota_sync_events ADD COLUMN IF NOT EXISTS level text NOT NULL DEFAULT 'info';
ALTER TABLE public.ota_sync_jobs ADD COLUMN IF NOT EXISTS error text;
ALTER TABLE public.ota_sync_jobs ADD COLUMN IF NOT EXISTS run_after timestamptz NOT NULL DEFAULT now();
ALTER TABLE public.ota_reservations ADD COLUMN IF NOT EXISTS external_status text NOT NULL DEFAULT 'confirmed';
ALTER TABLE public.ota_reservations ADD COLUMN IF NOT EXISTS gross_amount numeric(12,2) NOT NULL DEFAULT 0;
ALTER TABLE public.ota_reservations ADD COLUMN IF NOT EXISTS commission_amount numeric(12,2) NOT NULL DEFAULT 0;

CREATE TABLE IF NOT EXISTS public.ota_inventory_overrides (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  room_type_id uuid NOT NULL,
  for_date date NOT NULL,
  allotment integer,
  stop_sell boolean NOT NULL DEFAULT false,
  min_stay integer NOT NULL DEFAULT 1,
  max_stay integer,
  closed_to_arrival boolean NOT NULL DEFAULT false,
  closed_to_departure boolean NOT NULL DEFAULT false,
  updated_by uuid,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (room_type_id, for_date)
);

CREATE TABLE IF NOT EXISTS public.ota_rate_rules (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  connection_id uuid REFERENCES public.ota_connections(id) ON DELETE CASCADE,
  room_type_id uuid,
  name text NOT NULL,
  kind text NOT NULL DEFAULT 'seasonal',
  priority integer NOT NULL DEFAULT 100,
  start_date date,
  end_date date,
  days_of_week integer[] NOT NULL DEFAULT '{0,1,2,3,4,5,6}',
  adjustment_type text NOT NULL DEFAULT 'percent',
  adjustment_value numeric(8,2) NOT NULL DEFAULT 0,
  min_price numeric(12,2),
  max_price numeric(12,2),
  min_stay integer NOT NULL DEFAULT 1,
  stop_sell boolean NOT NULL DEFAULT false,
  active boolean NOT NULL DEFAULT true,
  created_by uuid,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.ota_notification_preferences (
  user_id uuid PRIMARY KEY,
  email_on_failure boolean NOT NULL DEFAULT true,
  email_on_conflict boolean NOT NULL DEFAULT true,
  email_on_parity_mismatch boolean NOT NULL DEFAULT true,
  webhook_url text,
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.ota_booking_conflicts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  connection_id uuid REFERENCES public.ota_connections(id) ON DELETE CASCADE,
  external_reservation_id text,
  conflict_type text NOT NULL DEFAULT 'overbooking',
  status text NOT NULL DEFAULT 'open',
  details jsonb NOT NULL DEFAULT '{}'::jsonb,
  resolution_note text,
  resolved_by uuid,
  resolved_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.ota_rate_parity_checks (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  connection_id uuid REFERENCES public.ota_connections(id) ON DELETE CASCADE,
  room_type_id uuid,
  check_date date NOT NULL,
  pms_rate numeric(12,2) NOT NULL,
  ota_rate numeric(12,2) NOT NULL,
  diff_pct numeric(6,2) NOT NULL DEFAULT 0,
  status text NOT NULL DEFAULT 'match',
  checked_at timestamptz NOT NULL DEFAULT now()
);
