-- Better Auth identity/session schema. This is intentionally separate from
-- Supabase auth.users so both systems can coexist during the cutover.
create schema if not exists better_auth;

create table if not exists public.user (
  id text primary key,
  name text not null,
  email text not null unique,
  "emailVerified" boolean not null default false,
  image text,
  "createdAt" timestamptz not null default now(),
  "updatedAt" timestamptz not null default now(),
  role text not null default 'user',
  "twoFactorEnabled" boolean not null default false,
  "banned" boolean not null default false,
  "banReason" text,
  "banExpires" timestamptz
);

create table if not exists public.session (
  id text primary key,
  "expiresAt" timestamptz not null,
  token text not null unique,
  "createdAt" timestamptz not null default now(),
  "updatedAt" timestamptz not null default now(),
  "ipAddress" text,
  "userAgent" text,
  "userId" text not null references public.user(id) on delete cascade,
  "activeOrganizationId" text
);
create index if not exists better_auth_session_user_idx on public.session ("userId");
create index if not exists better_auth_session_expires_idx on public.session ("expiresAt");
alter table public.session add column if not exists "impersonatedBy" text;

create table if not exists public.account (
  id text primary key,
  "accountId" text not null,
  "providerId" text not null,
  "userId" text not null references public.user(id) on delete cascade,
  "accessToken" text,
  "refreshToken" text,
  "idToken" text,
  "accessTokenExpiresAt" timestamptz,
  "refreshTokenExpiresAt" timestamptz,
  scope text,
  password text,
  "createdAt" timestamptz not null default now(),
  "updatedAt" timestamptz not null default now()
);
create unique index if not exists better_auth_account_provider_idx on public.account ("providerId", "accountId");

create table if not exists public.verification (
  id text primary key,
  identifier text not null,
  value text not null,
  "expiresAt" timestamptz not null,
  "createdAt" timestamptz not null default now(),
  "updatedAt" timestamptz not null default now()
);
create index if not exists better_auth_verification_identifier_idx on public.verification (identifier);

create table if not exists public."twoFactor" (
  id text primary key,
  "userId" text not null references public.user(id) on delete cascade,
  secret text,
  "backupCodes" text,
  verified boolean not null default false,
  "failedVerificationCount" integer not null default 0,
  "lockedUntil" timestamptz,
  unique ("userId")
);
alter table public."twoFactor" add column if not exists verified boolean not null default false;
alter table public."twoFactor" add column if not exists "failedVerificationCount" integer not null default 0;
alter table public."twoFactor" add column if not exists "lockedUntil" timestamptz;

create table if not exists public.organization (
  id text primary key,
  name text not null,
  slug text not null unique,
  logo text,
  metadata text,
  "createdAt" timestamptz not null default now()
);

create table if not exists public.member (
  id text primary key,
  "organizationId" text not null references public.organization(id) on delete cascade,
  "userId" text not null references public.user(id) on delete cascade,
  role text not null,
  "createdAt" timestamptz not null default now(),
  unique ("organizationId", "userId")
);

create table if not exists public.invitation (
  id text primary key,
  "organizationId" text not null references public.organization(id) on delete cascade,
  email text not null,
  role text,
  status text not null default 'pending',
  "expiresAt" timestamptz not null,
  "inviterId" text not null references public.user(id),
  "createdAt" timestamptz not null default now()
);

-- Keep the legacy app role catalog authoritative until all domain functions
-- have moved to Better Auth session context.
comment on schema better_auth is 'Better Auth identity/session boundary; domain authorization remains in public.user_roles during migration.';

create table if not exists public.ai_conversations (
  id uuid primary key default gen_random_uuid(),
  user_id text not null,
  title text not null default 'AI Manager',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists ai_conversations_user_idx on public.ai_conversations (user_id, updated_at desc);

create table if not exists public.ai_messages (
  id uuid primary key default gen_random_uuid(),
  conversation_id uuid not null references public.ai_conversations(id) on delete cascade,
  role text not null check (role in ('user', 'assistant', 'system')),
  content jsonb not null,
  created_at timestamptz not null default now()
);
create index if not exists ai_messages_conversation_idx on public.ai_messages (conversation_id, created_at);

create table if not exists public.ai_insights (
  id uuid primary key default gen_random_uuid(),
  for_date date not null,
  category text not null,
  title text not null,
  body text not null,
  severity text not null default 'info',
  data jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);
create index if not exists ai_insights_date_idx on public.ai_insights (for_date, created_at desc);

create table if not exists public.hotel_setup_drafts (
  id uuid primary key default gen_random_uuid(),
  owner_user_id text not null unique,
  organization_key text not null default 'org_owner_primary',
  setup_mode text not null default 'GUIDED_SELF_SERVICE',
  current_step integer not null default 0,
  completed_steps jsonb not null default '[]'::jsonb,
  step_data jsonb not null default '{}'::jsonb,
  status text not null default 'IN_PROGRESS',
  fixture_key text,
  version integer not null default 1,
  last_saved_at timestamptz not null default now(),
  created_at timestamptz not null default now()
);
create index if not exists hotel_setup_drafts_org_idx on public.hotel_setup_drafts (organization_key);
