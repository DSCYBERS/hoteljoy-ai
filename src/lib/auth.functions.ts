import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";

export const getMe = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { supabase, userId } = context;
    const [{ data: profile }, { data: roles }, { data: rolePerms }, { data: allPerms }] =
      await Promise.all([
        supabase.from("profiles").select("*").eq("id", userId).maybeSingle(),
        supabase.from("user_roles").select("role").eq("user_id", userId),
        supabase.from("role_permissions").select("role, permissions(key)"),
        supabase.from("permissions").select("key"),
      ]);
    const roleList = (roles ?? []).map((r) => r.role as string);
    const perms = new Set<string>();
    for (const rp of rolePerms ?? []) {
      if (roleList.includes(rp.role as string)) {
        const p = (rp as unknown as { permissions: { key: string } | null }).permissions;
        if (p?.key) perms.add(p.key);
      }
    }
    return {
      userId,
      profile,
      roles: roleList,
      permissions: Array.from(perms),
      allPermissions: (allPerms ?? []).map((p) => p.key as string),
    };
  });
