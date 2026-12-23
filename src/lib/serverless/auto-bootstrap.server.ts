import { Pool } from "@neondatabase/serverless";

export interface BootstrapResult {
  ready: boolean;
  ranDdl: boolean;
  tablesVerified: number;
  durationMs: number;
  bootstrappedAt: string;
  skippedReason?: string;
}

let inFlightBootstrap: Promise<BootstrapResult> | null = null;
let lastBootstrapResult: BootstrapResult | null = null;

const SCHEMA_VERSION = "2026.12.13-serverless-v2";
const ADVISORY_LOCK_KEY = 88421001;

const SERVERLESS_BOOTSTRAP_SQL = `
-- 1. Bootstrap & Weekly Backup Tracking Tables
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

-- 2. Direct Identity / Better Auth Core Tables (Zero third-party auth dependency)
CREATE TABLE IF NOT EXISTS public."user" (
  id text PRIMARY KEY,
  name text NOT NULL,
  email text NOT NULL UNIQUE,
  "emailVerified" boolean NOT NULL DEFAULT false,
  image text,
  "createdAt" timestamptz NOT NULL DEFAULT now(),
  "updatedAt" timestamptz NOT NULL DEFAULT now(),
  role text NOT NULL DEFAULT 'user',
  "twoFactorEnabled" boolean NOT NULL DEFAULT false,
  "banned" boolean NOT NULL DEFAULT false,
  "banReason" text,
  "banExpires" timestamptz
);

CREATE TABLE IF NOT EXISTS public."session" (
  id text PRIMARY KEY,
  "expiresAt" timestamptz NOT NULL,
  token text NOT NULL UNIQUE,
  "createdAt" timestamptz NOT NULL DEFAULT now(),
  "updatedAt" timestamptz NOT NULL DEFAULT now(),
  "ipAddress" text,
  "userAgent" text,
  "userId" text NOT NULL REFERENCES public."user"(id) ON DELETE CASCADE,
  "activeOrganizationId" text,
  "impersonatedBy" text
);
CREATE INDEX IF NOT EXISTS better_auth_session_user_idx ON public."session" ("userId");
CREATE INDEX IF NOT EXISTS better_auth_session_expires_idx ON public."session" ("expiresAt");

CREATE TABLE IF NOT EXISTS public."account" (
  id text PRIMARY KEY,
  "accountId" text NOT NULL,
  "providerId" text NOT NULL,
  "userId" text NOT NULL REFERENCES public."user"(id) ON DELETE CASCADE,
  "accessToken" text,
  "refreshToken" text,
  "idToken" text,
  "accessTokenExpiresAt" timestamptz,
  "refreshTokenExpiresAt" timestamptz,
  scope text,
  password text,
  "createdAt" timestamptz NOT NULL DEFAULT now(),
  "updatedAt" timestamptz NOT NULL DEFAULT now()
);
CREATE UNIQUE INDEX IF NOT EXISTS better_auth_account_provider_idx ON public."account" ("providerId", "accountId");

CREATE TABLE IF NOT EXISTS public."verification" (
  id text PRIMARY KEY,
  identifier text NOT NULL,
  value text NOT NULL,
  "expiresAt" timestamptz NOT NULL,
  "createdAt" timestamptz NOT NULL DEFAULT now(),
  "updatedAt" timestamptz NOT NULL DEFAULT now()
);

-- 3. White-label & AI Settings Core Tables
CREATE TABLE IF NOT EXISTS public.ai_user_settings (
  user_id text PRIMARY KEY,
  openrouter_key_ciphertext text,
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.white_label_settings (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  owner_user_id text NOT NULL UNIQUE,
  partner_name text NOT NULL,
  custom_domain text,
  primary_color text NOT NULL DEFAULT '#0F172A',
  accent_color text NOT NULL DEFAULT '#059669',
  commission_pct numeric(5, 2) NOT NULL DEFAULT 0,
  status text NOT NULL DEFAULT 'DRAFT',
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- 4. Default Property Guarantee (Non-destructive)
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
VALUES (
  'default',
  'Cove House Hotel',
  'Goa',
  'Goa',
  'IN',
  15.490930,
  73.827850,
  '{"qr_concierge_enabled":true,"allow_room_charge":true,"allow_pay_now":true,"default_language":"en"}'::jsonb
)
ON CONFLICT (slug) DO NOTHING;
`;

export async function runServerlessAutoBootstrap(options?: { force?: boolean }): Promise<BootstrapResult> {
  if (!options?.force && lastBootstrapResult?.ready) {
    return lastBootstrapResult;
  }
  if (!options?.force && inFlightBootstrap) {
    return inFlightBootstrap;
  }

  const run = async (): Promise<BootstrapResult> => {
    const started = Date.now();
    const databaseUrl = process.env.DATABASE_URL?.trim();
    if (!databaseUrl) {
      return {
        ready: false,
        ranDdl: false,
        tablesVerified: 0,
        durationMs: Date.now() - started,
        bootstrappedAt: new Date().toISOString(),
        skippedReason: "DATABASE_URL is not configured",
      };
    }

    const pool = new Pool({ connectionString: databaseUrl, max: 3 });
    const client = await pool.connect();
    try {
      await client.query("SELECT pg_advisory_lock($1)", [ADVISORY_LOCK_KEY]);

      let needsBootstrap = Boolean(options?.force);
      if (!needsBootstrap) {
        const versionRes = await client
          .query(`SELECT schema_version FROM public.serverless_bootstrap_state WHERE id = 'primary' LIMIT 1`)
          .catch(() => null);
        const existingVersion = versionRes?.rows?.[0]?.schema_version;
        if (existingVersion !== SCHEMA_VERSION) {
          needsBootstrap = true;
        }
      }

      if (needsBootstrap) {
        await client.query(SERVERLESS_BOOTSTRAP_SQL);
      }

      const countRes = await client.query(
        `SELECT count(*)::int AS cnt FROM information_schema.tables WHERE table_schema = 'public' AND table_type = 'BASE TABLE'`,
      );
      const tablesVerified = Number(countRes.rows[0]?.cnt ?? 0);

      await client.query(
        `INSERT INTO public.serverless_bootstrap_state (id, schema_version, last_bootstrapped_at, tables_count, metadata)
         VALUES ('primary', $1, now(), $2, jsonb_build_object('mode', 'serverless-neon', 'auto_setup', true))
         ON CONFLICT (id) DO UPDATE
         SET schema_version = EXCLUDED.schema_version,
             last_bootstrapped_at = now(),
             tables_count = EXCLUDED.tables_count,
             metadata = EXCLUDED.metadata`,
        [SCHEMA_VERSION, tablesVerified],
      );

      const result: BootstrapResult = {
        ready: true,
        ranDdl: needsBootstrap,
        tablesVerified,
        durationMs: Date.now() - started,
        bootstrappedAt: new Date().toISOString(),
      };
      lastBootstrapResult = result;
      return result;
    } finally {
      await client.query("SELECT pg_advisory_unlock($1)", [ADVISORY_LOCK_KEY]).catch(() => {});
      client.release();
      await pool.end().catch(() => {});
    }
  };

  inFlightBootstrap = run().finally(() => {
    inFlightBootstrap = null;
  });

  return inFlightBootstrap;
}
