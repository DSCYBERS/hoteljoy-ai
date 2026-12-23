import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { z } from "zod";
import { writeAudit } from "./audit.server";

const uuid = z.string().uuid();

// --------------------------------------------------------------- segments
export const listGuestSegments = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { data, error } = await context.supabase
      .from("guest_segments")
      .select("*")
      .order("category", { ascending: true })
      .order("name", { ascending: true });
    if (error) {
      if (error.code === "PGRST205") return [];
      throw error;
    }
    return data ?? [];
  });

export const upsertGuestSegment = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .validator((d) =>
    z.object({
      id: uuid.optional(),
      name: z.string().trim().min(2).max(120),
      slug: z.string().trim().min(2).max(80),
      description: z.string().max(500).nullable().optional(),
      category: z.enum(["vip", "business", "leisure", "wedding", "corporate", "at-risk", "loyal", "dynamic"]).default("dynamic"),
      rules: z.record(z.string(), z.any()).default({}),
      is_ai_driven: z.boolean().default(true),
    }).parse(d),
  )
  .handler(async ({ data, context }) => {
    const { supabase, userId } = context;
    const { id, ...rest } = data;
    const q = id
      ? supabase.from("guest_segments").update(rest as never).eq("id", id).select().single()
      : supabase.from("guest_segments").insert({ ...rest, created_by: userId } as never).select().single();
    const { data: row, error } = await q;
    if (error) throw error;
    await writeAudit(supabase, userId, id ? "crm.segment.update" : "crm.segment.create", "guest_segment", row.id, { name: data.name });
    return row;
  });

export const deleteGuestSegment = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .validator((d) => z.object({ id: uuid }).parse(d))
  .handler(async ({ data, context }) => {
    const { supabase, userId } = context;
    const { error } = await supabase.from("guest_segments").delete().eq("id", data.id);
    if (error) throw error;
    await writeAudit(supabase, userId, "crm.segment.delete", "guest_segment", data.id, {});
    return { ok: true };
  });

// --------------------------------------------------------------- segment membership
export const listGuestSegmentMemberships = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .validator((d) => z.object({ segment_id: uuid.optional(), guest_id: uuid.optional() }).parse(d ?? {}))
  .handler(async ({ data, context }) => {
    const { supabase } = context;
    let q = supabase.from("guest_segment_memberships").select("*, guest_segments(name, category), guests(full_name, email, loyalty_tier)");
    if (data?.segment_id) q = q.eq("segment_id", data.segment_id);
    if (data?.guest_id) q = q.eq("guest_id", data.guest_id);
    const { data: rows, error } = await q.order("assigned_at", { ascending: false });
    if (error) throw error;
    return rows ?? [];
  });

export const evaluateSegmentMembership = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .validator((d) => z.object({ segment_id: uuid }).parse(d))
  .handler(async ({ data, context }) => {
    const { supabase, userId } = context;
    const { data: segment } = await supabase.from("guest_segments").select("*").eq("id", data.segment_id).single();
    if (!segment) throw new Error("Segment not found.");

    const rules = (segment as any).rules ?? {};
    const field = String(rules.field ?? "loyalty_tier");
    const op = String(rules.operator ?? "eq");
    const value = rules.value;

    // Fetch guests and apply the segment rule client-side (deterministic, no AI dependency).
    const { data: guests, error } = await supabase.from("guests").select("*").order("full_name");
    if (error) throw error;

    const matches = (guests ?? []).filter((g: any) => {
      const gv = g[field];
      switch (op) {
        case "eq": return String(gv ?? "") === String(value ?? "");
        case "ne": return String(gv ?? "") !== String(value ?? "");
        case "gt": return Number(gv) > Number(value);
        case "lt": return Number(gv) < Number(value);
        case "gte": return Number(gv) >= Number(value);
        case "lte": return Number(gv) <= Number(value);
        case "includes": return Array.isArray(gv) && gv.includes(value);
        default: return false;
      }
    });

    // Replace memberships for this segment.
    await supabase.from("guest_segment_memberships").delete().eq("segment_id", data.segment_id);
    const rows = matches.map((g: any) => ({
      segment_id: data.segment_id,
      guest_id: g.id,
      confidence: 100,
      assigned_by: segment.is_ai_driven ? "ai" : "manual",
    }));
    if (rows.length) {
      const { error: insErr } = await supabase.from("guest_segment_memberships").insert(rows as never);
      if (insErr) throw insErr;
    }

    const count = rows.length;
    await supabase.from("guest_segments").update({ member_count: count } as never).eq("id", data.segment_id);
    await writeAudit(supabase, userId, "crm.segment.evaluate", "guest_segment", data.segment_id, { matches: count });
    return { segment_id: data.segment_id, matches: count };
  });

// --------------------------------------------------------------- campaigns
export const listMarketingCampaigns = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { data, error } = await context.supabase
      .from("marketing_campaigns")
      .select("*")
      .order("created_at", { ascending: false });
    if (error) {
      if (error.code === "PGRST205") return [];
      throw error;
    }
    return data ?? [];
  });

export const upsertMarketingCampaign = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .validator((d) =>
    z.object({
      id: uuid.optional(),
      name: z.string().trim().min(2).max(160),
      slug: z.string().trim().min(2).max(100),
      description: z.string().max(500).nullable().optional(),
      channel: z.enum(["email", "sms", "whatsapp"]).default("email"),
      status: z.enum(["draft", "scheduled", "sending", "sent", "paused", "archived"]).default("draft"),
      segment_ids: z.array(z.string().uuid()).default([]),
      template: z.string().max(200).nullable().optional(),
      subject: z.string().max(200).nullable().optional(),
      body: z.string().nullable().optional(),
      send_at: z.string().datetime().nullable().optional(),
    }).parse(d),
  )
  .handler(async ({ data, context }) => {
    const { supabase, userId } = context;
    const { id, ...rest } = data;
    const q = id
      ? supabase.from("marketing_campaigns").update(rest as never).eq("id", id).select().single()
      : supabase.from("marketing_campaigns").insert({ ...rest, created_by: userId } as never).select().single();
    const { data: row, error } = await q;
    if (error) throw error;
    await writeAudit(supabase, userId, id ? "crm.campaign.update" : "crm.campaign.create", "marketing_campaign", row.id, { name: data.name, channel: data.channel });
    return row;
  });

export const deleteMarketingCampaign = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .validator((d) => z.object({ id: uuid }).parse(d))
  .handler(async ({ data, context }) => {
    const { supabase, userId } = context;
    const { error } = await supabase.from("marketing_campaigns").delete().eq("id", data.id);
    if (error) throw error;
    await writeAudit(supabase, userId, "crm.campaign.delete", "marketing_campaign", data.id, {});
    return { ok: true };
  });

export const setCampaignStatus = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .validator((d) =>
    z.object({ id: uuid, status: z.enum(["draft", "scheduled", "sending", "sent", "paused", "archived"]) }).parse(d),
  )
  .handler(async ({ data, context }) => {
    const { supabase, userId } = context;
    const { error } = await supabase
      .from("marketing_campaigns")
      .update({ status: data.status } as never)
      .eq("id", data.id);
    if (error) throw error;
    await writeAudit(supabase, userId, `crm.campaign.${data.status}`, "marketing_campaign", data.id, {});
    return { ok: true };
  });

// --------------------------------------------------------------- campaign recipients & metrics
export const listCampaignRecipients = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .validator((d) => z.object({ campaign_id: uuid }).parse(d))
  .handler(async ({ data, context }) => {
    const { data: rows, error } = await context.supabase
      .from("campaign_recipients")
      .select("*, guests(full_name, email, phone, loyalty_tier)")
      .eq("campaign_id", data.campaign_id)
      .order("created_at", { ascending: false });
    if (error) throw error;
    return rows ?? [];
  });

export const listCampaignMetrics = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { data, error } = await context.supabase
      .from("campaign_metrics")
      .select("*, marketing_campaigns(name, channel)")
      .order("date", { ascending: false });
    if (error) {
      if (error.code === "PGRST205") return [];
      throw error;
    }
    return data ?? [];
  });

// --------------------------------------------------------------- loyalty program
export const listLoyaltyProgram = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { data, error } = await context.supabase
      .from("loyalty_program")
      .select("*")
      .order("tier_level", { ascending: true });
    if (error) {
      if (error.code === "PGRST205") return [];
      throw error;
    }
    return data ?? [];
  });

export const upsertLoyaltyProgram = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .validator((d) =>
    z.object({
      id: uuid.optional(),
      tier_name: z.string().trim().min(2).max(80),
      tier_level: z.number().int().min(1).max(100),
      min_points: z.number().int().min(0).default(0),
      benefits: z.array(z.string()).default([]),
      perks: z.array(z.string()).default([]),
    }).parse(d),
  )
  .handler(async ({ data, context }) => {
    const { supabase, userId } = context;
    const { id, ...rest } = data;
    const q = id
      ? supabase.from("loyalty_program").update(rest as never).eq("id", id).select().single()
      : supabase.from("loyalty_program").insert(rest as never).select().single();
    const { data: row, error } = await q;
    if (error) throw error;
    await writeAudit(supabase, userId, id ? "crm.loyalty.update" : "crm.loyalty.create", "loyalty_program", row.id, { tier: data.tier_name });
    return row;
  });

// --------------------------------------------------------------- loyalty transactions
export const listLoyaltyTransactions = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .validator((d) => z.object({ guest_id: uuid.optional() }).parse(d ?? {}))
  .handler(async ({ data, context }) => {
    let q = context.supabase.from("loyalty_transactions").select("*, guests(full_name, email, loyalty_tier)").order("created_at", { ascending: false });
    if (data?.guest_id) q = q.eq("guest_id", data.guest_id);
    const { data: rows, error } = await q;
    if (error) throw error;
    return rows ?? [];
  });

export const upsertLoyaltyTransaction = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .validator((d) =>
    z.object({
      guest_id: uuid,
      type: z.enum(["earn", "burn", "adjust", "expire"]).default("earn"),
      points: z.number().int().default(0),
      balance_after: z.number().int().default(0),
      reason: z.string().max(300).nullable().optional(),
      reference_type: z.string().max(80).nullable().optional(),
      reference_id: uuid.nullable().optional(),
    }).parse(d),
  )
  .handler(async ({ data, context }) => {
    const { supabase, userId } = context;
    const { error } = await supabase.from("loyalty_transactions").insert({
      ...data, created_by: userId,
    } as never);
    if (error) throw error;
    // Keep the guest's loyalty_tier in sync with their points balance.
    const { data: tierRow } = await supabase
      .from("loyalty_program")
      .select("tier_name, min_points")
      .order("min_points", { ascending: false })
      .lte("min_points", data.balance_after)
      .limit(1)
      .maybeSingle();
    if (tierRow) {
      await supabase.from("guests").update({ loyalty_tier: tierRow.tier_name } as never).eq("id", data.guest_id);
    }
    await writeAudit(supabase, userId, "crm.loyalty.transaction", "loyalty_transaction", null, { guest: data.guest_id, type: data.type, points: data.points });
    return { ok: true };
  });

// --------------------------------------------------------------- guest preferences
export const upsertGuestPreferences = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .validator((d) =>
    z.object({
      guest_id: uuid,
      room_type: z.string().max(80).nullable().optional(),
      floor: z.number().int().min(1).max(100).nullable().optional(),
      pillow: z.string().max(80).nullable().optional(),
      dietary: z.array(z.string()).default([]),
      allergies: z.array(z.string()).default([]),
      language: z.string().max(10).nullable().optional(),
      newspaper: z.boolean().default(false),
      wake_up_call: z.string().nullable().optional(),
      minibar_pref: z.array(z.string()).default([]),
      notes: z.string().max(500).nullable().optional(),
    }).parse(d),
  )
  .handler(async ({ data, context }) => {
    const { supabase, userId } = context;
    const { guest_id, ...rest } = data;
    const { data: row, error } = await supabase
      .from("guest_preferences")
      .upsert({ guest_id, ...rest } as never, { onConflict: "guest_id" })
      .select()
      .single();
    if (error) throw error;
    await writeAudit(supabase, userId, "crm.preferences.upsert", "guest_preferences", guest_id, {});
    return row;
  });

export const listGuestPreferences = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .validator((d) => z.object({ guest_id: uuid }).parse(d))
  .handler(async ({ data, context }) => {
    const { data: row, error } = await context.supabase
      .from("guest_preferences")
      .select("*")
      .eq("guest_id", data.guest_id)
      .maybeSingle();
    if (error) throw error;
    return row ?? null;
  });

// --------------------------------------------------------------- guest communications
export const listGuestCommunications = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .validator((d) => z.object({ guest_id: uuid.optional(), channel: z.string().optional(), limit: z.number().int().min(1).max(200).default(100) }).parse(d ?? {}))
  .handler(async ({ data, context }) => {
    let q = context.supabase
      .from("guest_communications")
      .select("*, guests(full_name, email, phone)")
      .order("created_at", { ascending: false })
      .limit(data.limit);
    if (data?.guest_id) q = q.eq("guest_id", data.guest_id);
    if (data?.channel) q = q.eq("channel", data.channel);
    const { data: rows, error } = await q;
    if (error) throw error;
    return rows ?? [];
  });

export const createGuestCommunication = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .validator((d) =>
    z.object({
      guest_id: uuid,
      channel: z.enum(["email", "sms", "whatsapp", "call", "in-person"]).default("email"),
      direction: z.enum(["inbound", "outbound"]).default("outbound"),
      subject: z.string().max(200).nullable().optional(),
      body: z.string().nullable().optional(),
      status: z.enum(["sent", "delivered", "read", "failed"]).default("sent"),
      campaign_id: uuid.nullable().optional(),
      external_message_id: z.string().max(200).nullable().optional(),
      metadata: z.record(z.string(), z.any()).default({}),
    }).parse(d),
  )
  .handler(async ({ data, context }) => {
    const { supabase, userId } = context;
    const { data: row, error } = await supabase
      .from("guest_communications")
      .insert({ ...data, created_by: userId } as never)
      .select()
      .single();
    if (error) throw error;
    await writeAudit(supabase, userId, "crm.communication.create", "guest_communication", row.id, { channel: data.channel, direction: data.direction });
    return row;
  });
