// Property-scoped authorization for HotelJoy AI.
// Every data row is scoped to a property_id. Memberships grant role-based access.
// Super Admin / Platform Admin bypass property scoping.
//
// NOTE: property_members, properties, organizations are not yet in the generated
// Supabase client types (pending migrations); this file uses `any` for those tables.
/* eslint-disable @typescript-eslint/no-explicit-any */

import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { z } from "zod";
import { writeAudit } from "./audit.server";
import { roleRank, type Role } from "./roles";

const PROPERTY_ROLES = [
  "owner",
  "general_manager",
  "receptionist",
  "accountant",
  "housekeeping",
  "maintenance",
  "staff",
] as const;

export const listMyProperties = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { supabase, userId } = context;
    const db = supabase as any;
    const { data: roles } = await db.from("user_roles").select("role").eq("user_id", userId);
    const isSuper = (roles ?? []).some((r: any) => r.role === "super_admin");

    let query = db
      .from("properties")
      .select("*, organizations(legal_name, trade_name, gstin, verification_status)");
    if (!isSuper) {
      const { data: members } = await db
        .from("property_members")
        .select("property_id")
        .eq("user_id", userId);
      const ids = (members ?? []).map((m: any) => m.property_id);
      if (ids.length === 0) return [];
      query = query.in("id", ids);
    }
    const { data, error } = await query.order("name");
    if (error) throw error;
    return (data ?? []).map((p: any) => ({ ...p, is_super_admin: isSuper }));
  });

export const getPropertyAccess = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) => z.object({ property_id: z.string().uuid() }).parse(d))
  .handler(async ({ data, context }) => {
    const { supabase, userId } = context;
    const db = supabase as any;
    const { data: roles } = await db.from("user_roles").select("role").eq("user_id", userId);
    const isSuper = (roles ?? []).some((r: any) => r.role === "super_admin");
    if (isSuper)
      return { property_id: data.property_id, role: "super_admin", rank: 100, allowed: true };

    const { data: member } = await db
      .from("property_members")
      .select("role")
      .eq("property_id", data.property_id)
      .eq("user_id", userId)
      .maybeSingle();
    if (!member) return { property_id: data.property_id, role: null, rank: 0, allowed: false };
    return {
      property_id: data.property_id,
      role: member.role as Role,
      rank: roleRank(member.role as Role),
      allowed: true,
    };
  });

export const checkPermission = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) =>
    z.object({ property_id: z.string().uuid(), permission: z.string() }).parse(d),
  )
  .handler(async ({ data, context }) => {
    const { supabase, userId } = context;
    const db = supabase as any;
    const { data: roles } = await db.from("user_roles").select("role").eq("user_id", userId);
    const isSuper = (roles ?? []).some((r: any) => r.role === "super_admin");
    if (isSuper) return { allowed: true, role: "super_admin" };

    const { data: member } = await db
      .from("property_members")
      .select("role")
      .eq("property_id", data.property_id)
      .eq("user_id", userId)
      .maybeSingle();
    if (!member) return { allowed: false, role: null };

    const role = member.role as Role;
    const { data: rolePerms } = await db
      .from("role_permissions")
      .select("permissions(key)")
      .eq("role", role);
    const has = (rolePerms ?? []).some(
      (rp: any) =>
        (rp as unknown as { permissions: { key: string } | null }).permissions?.key ===
        data.permission,
    );
    return { allowed: has, role };
  });

export const invitePropertyMember = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) =>
    z
      .object({
        property_id: z.string().uuid(),
        email: z.string().email(),
        role: z.enum(PROPERTY_ROLES).default("staff"),
      })
      .parse(d),
  )
  .handler(async ({ data, context }) => {
    const { supabase, userId } = context;
    const db = supabase as any;
    const { data: member } = await db
      .from("property_members")
      .select("role")
      .eq("property_id", data.property_id)
      .eq("user_id", userId)
      .maybeSingle();
    if (!member || !["owner", "general_manager"].includes(member.role))
      throw new Error("Not authorized to invite members.");

    const { data: existing } = await db
      .from("profiles")
      .select("id, email")
      .eq("email", data.email)
      .maybeSingle();
    const targetUserId = existing?.id as string | null;
    if (!targetUserId)
      throw new Error("User must have an account before being invited. Ask them to sign up first.");

    const { data: inserted, error } = await db
      .from("property_members")
      .insert({ property_id: data.property_id, user_id: targetUserId, role: data.role })
      .select()
      .single();
    if (error) throw error;

    await writeAudit(db, userId, "member.invite", "property_member", inserted.id, {
      property_id: data.property_id,
      email: data.email,
      role: data.role,
    });
    return inserted;
  });

export const removePropertyMember = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) =>
    z.object({ property_id: z.string().uuid(), member_id: z.string().uuid() }).parse(d),
  )
  .handler(async ({ data, context }) => {
    const { supabase, userId } = context;
    const db = supabase as any;
    const { data: member } = await db
      .from("property_members")
      .select("role")
      .eq("property_id", data.property_id)
      .eq("user_id", userId)
      .maybeSingle();
    if (!member || !["owner", "general_manager"].includes(member.role))
      throw new Error("Not authorized.");

    const { error } = await db.from("property_members").delete().eq("id", data.member_id);
    if (error) throw error;
    await writeAudit(db, userId, "member.remove", "property_member", data.member_id, {
      property_id: data.property_id,
    });
    return { ok: true };
  });
