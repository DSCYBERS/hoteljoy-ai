import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/integrations/supabase/types";

type AiContextClient = SupabaseClient<Database>;

type AiUserContext = {
  userId: string;
  email: string;
  name: string;
  roles: string[];
  permissions: string[];
  recentActivity: Array<{
    action: string;
    entityType: string;
    entityId: string | null;
    createdAt: string;
    metadata: Record<string, unknown>;
  }>;
};

/**
 * Builds the assistant's caller-scoped context. This is deliberately kept on
 * the server: the model may reason over it, but the browser never receives
 * service-role data or the complete audit log.
 */
export async function getAiUserContext(params: {
  supabase: AiContextClient;
  userId: string;
  email: string;
  name?: string | null;
  authRole?: string | null;
}): Promise<AiUserContext> {
  const { supabase, userId, email, name, authRole } = params;
  const [{ data: profile }, { data: roleRows }, { data: rolePerms }, { data: activity }] = await Promise.all([
    supabase.from("profiles").select("full_name, email").eq("id", userId).maybeSingle(),
    supabase.from("user_roles").select("role").eq("user_id", userId),
    supabase.from("role_permissions").select("role, permissions(key)"),
    supabase
      .from("audit_logs")
      .select("action, entity_type, entity_id, metadata, created_at")
      .eq("actor_id", userId)
      .order("created_at", { ascending: false })
      .limit(20),
  ]);

  const roles = Array.from(new Set([
    ...(roleRows ?? []).map((row) => String(row.role)),
    ...(authRole ? [authRole] : []),
  ]));
  const isSuperAdmin = roles.includes("super_admin");
  const permissions = new Set<string>();
  for (const row of (rolePerms ?? []) as Array<{ role: string; permissions: { key: string } | null }>) {
    if (isSuperAdmin || roles.includes(row.role)) {
      if (row.permissions?.key) permissions.add(row.permissions.key);
    }
  }

  return {
    userId,
    email: profile?.email ?? email,
    name: profile?.full_name ?? name ?? email.split("@")[0],
    roles,
    permissions: Array.from(permissions).sort(),
    recentActivity: (activity ?? []).map((row: any) => ({
      action: String(row.action ?? "unknown"),
      entityType: String(row.entity_type ?? "unknown"),
      entityId: row.entity_id ? String(row.entity_id) : null,
      createdAt: String(row.created_at ?? ""),
      metadata: row.metadata && typeof row.metadata === "object" ? row.metadata : {},
    })),
  };
}

export function formatAiUserContext(context: AiUserContext): string {
  const activity = context.recentActivity.length
    ? context.recentActivity
        .map((item) => `${item.createdAt} — ${item.action} ${item.entityType}${item.entityId ? ` (${item.entityId})` : ""}`)
        .join("; ")
    : "No recent recorded activity.";

  return `CALLER WORKSPACE CONTEXT (authoritative authorization boundary):
- Signed-in user: ${context.name} <${context.email}>
- User ID: ${context.userId}
- Roles: ${context.roles.join(", ") || "none assigned"}
- Effective permissions: ${context.permissions.join(", ") || "none listed"}
- Recent activity (last ${context.recentActivity.length} recorded events): ${activity}

Use this context to tailor recommendations. Never claim the user can perform an action unless the effective permissions support it. Never reveal data outside the user's workspace or permission scope. If an action would change records, explain the required permission and ask for explicit confirmation; do not pretend it was executed.`;
}
