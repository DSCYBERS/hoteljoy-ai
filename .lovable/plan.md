# AI Hotel OS — Full App Scaffold (v1)

Ship a production-ready foundation with **Staff & Roles Management** built out fully, and the other three modules scaffolded at basic CRUD level. All routes protected, role-gated, audited.

## Stack
- TanStack Start + React 19, Tailwind v4, shadcn/ui
- Lovable Cloud (Supabase): Postgres + Auth + RLS
- Server functions via `createServerFn` + `requireSupabaseAuth`
- Design: clean hospitality SaaS — deep navy `#0B1F3A` primary, warm sand `#E8DFCF` accent, Inter/DM Sans

## Roles
`owner` > `manager` > `receptionist` > `staff` (enum `app_role`). Stored in `user_roles` (never on profile). Security-definer `has_role()` + `has_min_role()` for RLS.

## Database (migrations)
- `profiles` (id → auth.users, full_name, phone, avatar_url, employee_code, department, hire_date, status, created_at)
- `user_roles` (user_id, role, assigned_by, assigned_at) — unique(user_id, role)
- `departments` (id, name, description)
- `permissions` (id, key, label, description) + `role_permissions` (role, permission_id) — for fine-grained toggles beyond base role
- `audit_logs` (id, actor_id, action, entity_type, entity_id, metadata jsonb, ip, user_agent, created_at) — write-only from app, admin-read
- **Basic scaffold tables** (for other 3 modules, so nav isn't dead):
  - `room_types`, `rooms` (number, type_id, floor, status)
  - `guests` (name, email, phone, id_document)
  - `reservations` (guest_id, room_id, check_in, check_out, status, total)
- All tables: GRANTs to authenticated + service_role, RLS enabled, policies via `has_min_role()`.
- Trigger `on_auth_user_created` → auto-insert profile + default `staff` role. First user auto-promoted to `owner`.
- Trigger `audit_user_role_changes` → log every role grant/revoke.

## Backend (server functions)
Grouped in `src/lib/`:
- `auth.functions.ts` — `getMe()` (profile + roles + permissions)
- `staff.functions.ts` — `listStaff`, `getStaff`, `inviteStaff` (owner/manager), `updateStaff`, `deactivateStaff`, `assignRole`, `revokeRole`
- `audit.functions.ts` — `listAuditLogs` with filters (actor, action, date range, entity)
- `permissions.functions.ts` — `listPermissions`, `setRolePermissions` (owner only)
- `rooms.functions.ts`, `guests.functions.ts`, `reservations.functions.ts` — basic list/create/update
- All mutating fns: Zod validation, role check via `has_min_role`, write to `audit_logs`.

## Frontend
- `/auth` — email+password + Google sign-in (public)
- `/_authenticated/` layout with sidebar (role-filtered nav) + topbar (user menu, sign out)
- `/dashboard` — KPI cards (staff count, rooms, today's reservations, recent audit events)
- `/staff` — table (search, filter by role/department/status), invite dialog, row → drawer with role editor, deactivate
- `/staff/roles` — role → permissions matrix (owner only)
- `/audit-logs` — filterable table (owner/manager)
- `/rooms`, `/guests`, `/reservations` — basic table + create dialog
- `/settings` — profile edit
- `/unauthorized`, `/not-found`

Reusable: `DataTable`, `RoleBadge`, `PageHeader`, `ConfirmDialog`, `EmptyState`, `StatCard`, `RoleGate` component.

## Business Logic Flows
1. **Signup** → trigger creates profile + `staff` role (first user → `owner`) → audit log entry.
2. **Invite staff** (manager+) → creates auth user via admin API → assigns role → audit → returns temp password.
3. **Role change** → `has_min_role(manager)` required; can't grant role ≥ own; trigger writes audit.
4. **Deactivate** → sets `profiles.status='inactive'`, revokes non-staff roles; user can't sign in via RLS check.
5. **Permission matrix** → owner toggles fine-grained perms per role; cached in `getMe`.
6. **All mutations** → audit log with actor, action, entity, before/after diff in metadata.

## Security
- RLS on every table, `TO authenticated` policies only (no anon)
- Role hierarchy enforced in DB, not just UI
- Owner cannot be demoted by non-owners; last owner cannot be removed
- Rate-limited invite endpoint
- Audit log immutable (no UPDATE/DELETE policies)
- Zod validation on all inputs, server-side length/format checks
- Google OAuth via Lovable broker

## Sample Data
Migration seeds: 3 room types, 12 rooms, 5 guests, 4 sample reservations, permissions catalog (~15 perms). Staff seeding happens on first real signup (first user = owner).

## Testing Plan
- Manual: sign up first user → verify owner role → invite manager → manager invites receptionist → receptionist cannot access `/staff/roles` → all actions appear in audit log
- RLS check: receptionist querying `user_roles` for others returns empty
- Build passes strict TS + no client bundle leaks of `.server` files

## Deliverables in this build
1. Enable Lovable Cloud
2. Migration with full schema + RLS + triggers + seed
3. All server functions
4. All routes + shared components + design tokens
5. Google + email auth wired
6. README section documenting roles/permissions

## Not in this pass (call out to user)
- Housekeeping workflows, folios, payments, PMS integrations, i18n, email invites (temp password shown in-app instead), 2FA
