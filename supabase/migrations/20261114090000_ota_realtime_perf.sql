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
