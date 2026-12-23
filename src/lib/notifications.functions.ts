import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { z } from "zod";

export const listNotifications = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { data, error } = await context.supabase.from("notifications")
      .select("*").order("created_at", { ascending: false }).limit(50);
    if (error) {
      if (error.code === "PGRST205") return [];
      throw error;
    }
    return data ?? [];
  });

export const markNotificationRead = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .validator((d) => z.object({ id: z.string().uuid().optional(), all: z.boolean().optional() }).parse(d))
  .handler(async ({ data, context }) => {
    const { supabase, userId } = context;
    let q = supabase.from("notifications").update({ read_at: new Date().toISOString() } as never).eq("user_id", userId).is("read_at", null);
    if (data.id) q = q.eq("id", data.id);
    const { error } = await q;
    if (error) {
      if (error.code === "PGRST205") return { ok: true };
      throw error;
    }
    return { ok: true };
  });

export const notifyMe = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .validator((d) => z.object({
    type: z.string().max(60),
    title: z.string().max(200),
    body: z.string().max(1000).optional(),
    entity_type: z.string().max(60).optional(),
    entity_id: z.string().max(120).optional(),
  }).parse(d))
  .handler(async ({ data, context }) => {
    const { supabase, userId } = context;
    const { data: row, error } = await supabase.from("notifications").insert({
      user_id: userId, ...data,
    } as never).select().single();
    if (error) throw error;
    return row;
  });
