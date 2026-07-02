import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { z } from "zod";
import { writeAudit } from "./audit.server";
import { ROLES, type Role } from "./roles";

const roleSchema = z.enum(ROLES as unknown as [Role, ...Role[]]);

export const listPermissionMatrix = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const [{ data: permissions }, { data: rp }] = await Promise.all([
      context.supabase.from("permissions").select("*").order("key"),
      context.supabase.from("role_permissions").select("role, permission_id"),
    ]);
    return { permissions: permissions ?? [], rolePermissions: rp ?? [] };
  });

export const setRolePermission = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) =>
    z.object({
      role: roleSchema,
      permissionId: z.string().uuid(),
      enabled: z.boolean(),
    }).parse(d),
  )
  .handler(async ({ data, context }) => {
    const { supabase, userId } = context;
    const { data: ok } = await supabase.rpc("has_role", { _user_id: userId, _role: "super_admin" });
    if (!ok) throw new Error("Only super admins can change permissions.");
    if (data.enabled) {
      await supabase.from("role_permissions").insert({ role: data.role, permission_id: data.permissionId });
    } else {
      await supabase.from("role_permissions").delete().eq("role", data.role).eq("permission_id", data.permissionId);
    }
    await writeAudit(supabase, userId, "permissions.update", "role", data.role, { permissionId: data.permissionId, enabled: data.enabled });
    return { ok: true };
  });
