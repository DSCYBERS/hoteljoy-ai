import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";

export const getMe = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { supabase, userId, claims } = context;

    const [{ data: profile }, { data: roles }, { data: rolePerms }, { data: allPerms }] =
      await Promise.all([
        supabase.from("profiles").select("*").eq("id", userId).maybeSingle(),
        supabase.from("user_roles").select("role").eq("user_id", userId),
        supabase.from("role_permissions").select("role, permissions(key)"),
        supabase.from("permissions").select("key"),
      ]);
    const dbRoles = ((roles ?? []) as Array<{ role: string }>).map((row) => row.role);
    const claimRole =
      (claims?.user_metadata?.role as string | undefined) ||
      (claims?.public_metadata?.role as string | undefined) ||
      (claims?.email === "admin@dscyber.in" ? "super_admin" : undefined);
    const roleList = Array.from(new Set([...dbRoles, ...(claimRole ? [claimRole] : [])]));
    const perms = new Set<string>();
    const isSuperAdmin = roleList.includes("super_admin");
    for (const rp of (rolePerms ?? []) as Array<{
      role: string;
      permissions: { key: string } | null;
    }>) {
      if (isSuperAdmin || roleList.includes(rp.role as string)) {
        const p = rp.permissions;
        if (p?.key) perms.add(p.key);
      }
    }
    return {
      userId,
      profile,
      roles: roleList,
      permissions: Array.from(perms),
      allPermissions: ((allPerms ?? []) as Array<{ key: string }>).map(
        (permission) => permission.key,
      ),
    };
  });
