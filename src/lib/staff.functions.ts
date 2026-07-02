import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { z } from "zod";
import { writeAudit } from "./audit.server";
import { ROLES, ROLE_RANK, type Role } from "./roles";

const roleSchema = z.enum(ROLES as unknown as [Role, ...Role[]]);
const DEFAULT_INVITE_ROLE: Role = "housekeeping";

async function requireMinRole(supabase: any, userId: string, minRank: number) {
  const { data } = await supabase.from("user_roles").select("role").eq("user_id", userId);
  const roles = (data ?? []).map((r: any) => r.role as Role);
  const max = roles.reduce((m: number, r: Role) => Math.max(m, ROLE_RANK[r] ?? 0), 0);
  if (max < minRank) throw new Error("Forbidden");
  return { roles, maxRank: max };
}

export const listStaff = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { supabase } = context;
    const [{ data: profiles, error }, { data: roles }] = await Promise.all([
      supabase.from("profiles").select("*").order("created_at", { ascending: false }),
      supabase.from("user_roles").select("user_id, role"),
    ]);
    if (error) throw error;
    const rolesByUser = new Map<string, string[]>();
    for (const r of roles ?? []) {
      const list = rolesByUser.get(r.user_id as string) ?? [];
      list.push(r.role as string);
      rolesByUser.set(r.user_id as string, list);
    }
    return (profiles ?? []).map((p) => ({ ...p, roles: rolesByUser.get(p.id) ?? [] }));
  });

export const inviteStaff = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) =>
    z.object({
      email: z.string().email().max(255),
      fullName: z.string().trim().min(1).max(100),
      role: roleSchema,
      department: z.string().max(80).optional(),
    }).parse(d),
  )
  .handler(async ({ data, context }) => {
    const { supabase, userId } = context;
    const { maxRank } = await requireMinRole(supabase, userId, ROLE_RANK.general_manager);
    if (ROLE_RANK[data.role] >= maxRank) {
      throw new Error("Cannot grant a role equal to or above your own.");
    }
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");

    const tempPassword = crypto.randomUUID().replace(/-/g, "").slice(0, 14) + "!A1";
    const { data: created, error } = await supabaseAdmin.auth.admin.createUser({
      email: data.email,
      password: tempPassword,
      email_confirm: true,
      user_metadata: { full_name: data.fullName },
    });
    if (error) throw new Error(error.message);
    const newId = created.user!.id;

    await supabaseAdmin.from("profiles").update({
      full_name: data.fullName,
      department: data.department ?? null,
    }).eq("id", newId);

    if (data.role !== DEFAULT_INVITE_ROLE) {
      await supabaseAdmin.from("user_roles").delete().eq("user_id", newId).eq("role", DEFAULT_INVITE_ROLE);
      await supabaseAdmin.from("user_roles").insert({ user_id: newId, role: data.role, assigned_by: userId });
    }

    await writeAudit(supabase, userId, "staff.invite", "user", newId, { email: data.email, role: data.role });
    return { userId: newId, tempPassword };
  });

export const updateStaff = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) =>
    z.object({
      id: z.string().uuid(),
      fullName: z.string().trim().min(1).max(100).optional(),
      phone: z.string().max(40).optional(),
      department: z.string().max(80).optional().nullable(),
      status: z.enum(["active", "inactive", "suspended"]).optional(),
    }).parse(d),
  )
  .handler(async ({ data, context }) => {
    const { supabase, userId } = context;
    await requireMinRole(supabase, userId, ROLE_RANK.general_manager);
    const patch: any = {};
    if (data.fullName !== undefined) patch.full_name = data.fullName;
    if (data.phone !== undefined) patch.phone = data.phone;
    if (data.department !== undefined) patch.department = data.department;
    if (data.status !== undefined) patch.status = data.status;
    const { error } = await supabase.from("profiles").update(patch).eq("id", data.id);
    if (error) throw error;
    await writeAudit(supabase, userId, "staff.update", "user", data.id, patch);
    return { ok: true };
  });

export const assignRole = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) => z.object({ userId: z.string().uuid(), role: roleSchema }).parse(d))
  .handler(async ({ data, context }) => {
    const { supabase, userId } = context;
    const { maxRank } = await requireMinRole(supabase, userId, ROLE_RANK.general_manager);
    if (ROLE_RANK[data.role] >= maxRank) {
      throw new Error("Cannot grant a role equal to or above your own.");
    }
    const { error } = await supabase
      .from("user_roles")
      .insert({ user_id: data.userId, role: data.role, assigned_by: userId });
    if (error && !error.message.includes("duplicate")) throw error;
    return { ok: true };
  });

export const revokeRole = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) => z.object({ userId: z.string().uuid(), role: roleSchema }).parse(d))
  .handler(async ({ data, context }) => {
    const { supabase, userId } = context;
    await requireMinRole(supabase, userId, ROLE_RANK.general_manager);
    if (data.role === "super_admin") {
      const { count } = await supabase.from("user_roles").select("*", { count: "exact", head: true }).eq("role", "super_admin");
      if ((count ?? 0) <= 1) throw new Error("Cannot remove the last super admin.");
    }
    const { error } = await supabase.from("user_roles").delete().eq("user_id", data.userId).eq("role", data.role);
    if (error) throw error;
    return { ok: true };
  });
