import fs from "node:fs";
import { Pool } from "@neondatabase/serverless";

for (const envFile of [".env", ".env.neon", ".env.local"]) {
  if (!fs.existsSync(envFile)) continue;
  for (const line of fs.readFileSync(envFile, "utf8").split(/\r?\n/)) {
    const match = line.match(/^([A-Za-z_][A-Za-z0-9_]*)=(.*)$/);
    if (!match || process.env[match[1]]) continue;
    process.env[match[1]] = match[2].trim().replace(/^(["'])(.*)\1$/, "$2");
  }
}

const databaseUrl = process.env.DATABASE_URL?.trim();
if (!databaseUrl) {
  console.log("Serverless bootstrap skipped: DATABASE_URL not configured in environment.");
  process.exit(0);
}

const pool = new Pool({ connectionString: databaseUrl, max: 2 });
const client = await pool.connect();

try {
  await client.query("SELECT pg_advisory_lock(88421001)");
  await client.query(`
    CREATE TABLE IF NOT EXISTS public.serverless_bootstrap_state (
      id text PRIMARY KEY DEFAULT 'primary',
      schema_version text NOT NULL,
      last_bootstrapped_at timestamptz NOT NULL DEFAULT now(),
      tables_count integer NOT NULL DEFAULT 0,
      metadata jsonb NOT NULL DEFAULT '{}'::jsonb
    );
    CREATE TABLE IF NOT EXISTS public.system_backups (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
      backup_name text NOT NULL UNIQUE,
      trigger_type text NOT NULL CHECK (trigger_type IN ('weekly_cron', 'manual', 'build', 'pre_migration')),
      status text NOT NULL DEFAULT 'completed' CHECK (status IN ('completed', 'failed', 'verified')),
      format text NOT NULL DEFAULT 'gzip-json-aes256gcm',
      encrypted boolean NOT NULL DEFAULT true,
      checksum_sha256 text NOT NULL,
      uncompressed_bytes bigint NOT NULL DEFAULT 0,
      compressed_bytes bigint NOT NULL DEFAULT 0,
      table_counts jsonb NOT NULL DEFAULT '{}'::jsonb,
      payload_envelope text NOT NULL,
      initiated_by text,
      file_path text,
      created_at timestamptz NOT NULL DEFAULT now(),
      verified_at timestamptz
    );
    CREATE INDEX IF NOT EXISTS system_backups_created_idx ON public.system_backups (created_at DESC);
    CREATE TABLE IF NOT EXISTS public.login_rate_limits (
      key_hash text PRIMARY KEY,
      attempts integer NOT NULL DEFAULT 0,
      first_attempt_at timestamptz NOT NULL DEFAULT now(),
      locked_until timestamptz
    );
    CREATE TABLE IF NOT EXISTS public.properties (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
      organization_id text NOT NULL DEFAULT 'default_org',
      slug text NOT NULL UNIQUE,
      name text NOT NULL,
      legal_name text,
      timezone text NOT NULL DEFAULT 'Asia/Kolkata',
      currency text NOT NULL DEFAULT 'INR',
      country_code text NOT NULL DEFAULT 'IN',
      address text DEFAULT '',
      city text,
      state text,
      postal_code text,
      latitude numeric(9, 6),
      longitude numeric(9, 6),
      phone text,
      support_email text,
      check_in_time time NOT NULL DEFAULT '14:00',
      check_out_time time NOT NULL DEFAULT '11:00',
      branding jsonb NOT NULL DEFAULT '{"primaryColor":"#102923","accentColor":"#c79b4b","welcomeTitle":"Welcome to your room"}'::jsonb,
      settings jsonb NOT NULL DEFAULT '{"qr_concierge_enabled":true,"allow_room_charge":true,"allow_pay_now":true,"default_language":"en"}'::jsonb,
      is_active boolean NOT NULL DEFAULT true,
      created_at timestamptz NOT NULL DEFAULT now(),
      updated_at timestamptz NOT NULL DEFAULT now()
    );
    INSERT INTO public.properties (slug, name, city, state, country_code, latitude, longitude, settings)
    VALUES ('default', 'Cove House Hotel', 'Goa', 'Goa', 'IN', 15.490930, 73.827850, '{"qr_concierge_enabled":true,"allow_room_charge":true,"allow_pay_now":true,"default_language":"en"}'::jsonb)
    ON CONFLICT (slug) DO NOTHING;
  `);

  const migrationFiles = [
    "supabase/migrations/20261121120000_better_auth_identity.sql",
    "supabase/migrations/20261122120000_ai_user_settings.sql",
    "supabase/migrations/20261122130000_white_label_control_plane.sql",
    "supabase/migrations/20261122140000_market_intelligence_neon.sql",
    "supabase/migrations/20261128000000_ota_provider_registry_and_connections.sql",
    "supabase/migrations/20261128000001_ota_full_infrastructure.sql",
    "supabase/migrations/20261208000000_smart_room_qr_concierge.sql",
  ];

  for (const file of migrationFiles) {
    if (fs.existsSync(file)) {
      const sql = fs.readFileSync(file, "utf8");
      await client.query(sql);
    }
  }

  const countRes = await client.query(
    `SELECT count(*)::int AS cnt FROM information_schema.tables WHERE table_schema = 'public' AND table_type = 'BASE TABLE'`,
  );
  const cnt = Number(countRes.rows[0]?.cnt ?? 0);

  await client.query(
    `INSERT INTO public.serverless_bootstrap_state (id, schema_version, last_bootstrapped_at, tables_count, metadata)
     VALUES ('primary', '2026.12.13-serverless-v2', now(), $1, '{"source":"build-bootstrap"}'::jsonb)
     ON CONFLICT (id) DO UPDATE
     SET schema_version = EXCLUDED.schema_version,
         last_bootstrapped_at = now(),
         tables_count = EXCLUDED.tables_count,
         metadata = EXCLUDED.metadata`,
    [cnt],
  );

  console.log(`Serverless Neon database verified & bootstrapped (${cnt} tables in public schema).`);
} finally {
  await client.query("SELECT pg_advisory_unlock(88421001)").catch(() => {});
  client.release();
  await pool.end().catch(() => {});
}
