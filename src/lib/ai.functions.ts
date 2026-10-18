import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { z } from "zod";
import { generateText } from "ai";
import { createLovableAiGatewayProvider } from "./ai-gateway.server";

// Get or create the user's single AI Manager conversation.
export const getOrCreateConversation = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { supabase, userId } = context;
    const { data: existing } = await supabase
      .from("ai_conversations")
      .select("id")
      .eq("user_id", userId)
      .order("created_at", { ascending: false })
      .limit(1)
      .maybeSingle();
    if (existing) return { id: existing.id as string };
    const { data, error } = await supabase
      .from("ai_conversations")
      .insert({ user_id: userId, title: "AI Manager" })
      .select("id")
      .single();
    if (error) throw error;
    return { id: data.id as string };
  });

export const loadConversationMessages = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) => z.object({ conversationId: z.string().uuid() }).parse(d))
  .handler(async ({ data, context }) => {
    const { data: rows, error } = await context.supabase
      .from("ai_messages")
      .select("id, role, content, created_at")
      .eq("conversation_id", data.conversationId)
      .order("created_at", { ascending: true });
    if (error) throw error;
    return rows ?? [];
  });

export const clearConversation = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) => z.object({ conversationId: z.string().uuid() }).parse(d))
  .handler(async ({ data, context }) => {
    const { error } = await context.supabase
      .from("ai_messages")
      .delete()
      .eq("conversation_id", data.conversationId);
    if (error) throw error;
    return { ok: true };
  });

// Generate daily executive insights via Lovable AI and cache them in ai_insights.
export const generateDailyInsights = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { supabase } = context;
    const today = new Date().toISOString().slice(0, 10);

    // Delete any existing insights for today (fresh regeneration)
    await supabase.from("ai_insights").delete().eq("for_date", today);

    // Pull recent aggregates for context
    const [rooms, payments, complaints, maintenance] = await Promise.all([
      supabase.from("rooms").select("status"),
      supabase
        .from("payments")
        .select("amount, created_at")
        .eq("status", "completed")
        .gte("created_at", `${new Date(Date.now() - 7 * 86400000).toISOString()}`),
      supabase
        .from("complaints")
        .select("subject, severity, status, created_at")
        .order("created_at", { ascending: false })
        .limit(20),
      supabase
        .from("maintenance_tickets")
        .select("title, priority, status")
        .in("status", ["open", "in_progress"]),
    ]);

    const totalRooms = rooms.data?.length ?? 0;
    const occ = (rooms.data ?? []).filter((r: any) => r.status === "occupied").length;
    const occPct = totalRooms > 0 ? Math.round((occ / totalRooms) * 100) : 0;
    const weekRev = (payments.data ?? []).reduce(
      (s: number, p: any) => s + Number(p.amount || 0),
      0,
    );

    const key = process.env.LOVABLE_API_KEY;
    if (!key) throw new Error("Missing LOVABLE_API_KEY");
    const gateway = createLovableAiGatewayProvider(key);
    const model = gateway("google/gemini-3-flash-preview");

    const prompt = `You are the AI hotel manager. Generate 4 concise executive insights for today (${today}) as a JSON array only, no prose.
Each item: {"category":"revenue|occupancy|staff|operations|guest|general","title":"...","body":"1-2 sentences with a specific recommendation","severity":"info|positive|warning|critical"}.

Current signals:
- Occupancy: ${occPct}% (${occ}/${totalRooms} rooms)
- Last 7 days revenue: INR ${weekRev.toFixed(0)}
- Open maintenance tickets: ${maintenance.data?.length ?? 0}
- Recent complaints: ${
      (complaints.data ?? [])
        .slice(0, 5)
        .map((c: any) => `[${c.severity}] ${c.subject}`)
        .join("; ") || "none"
    }

Return ONLY the JSON array.`;

    const { text } = await generateText({ model, prompt });

    let items: Array<{ category: string; title: string; body: string; severity: string }> = [];
    try {
      const cleaned = text
        .trim()
        .replace(/^```json\s*/i, "")
        .replace(/```\s*$/i, "");
      items = JSON.parse(cleaned);
      if (!Array.isArray(items)) items = [];
    } catch {
      items = [
        { category: "general", title: "AI Insight", body: text.slice(0, 500), severity: "info" },
      ];
    }

    const rows = items.slice(0, 6).map((i) => ({
      for_date: today,
      category: ["revenue", "occupancy", "staff", "operations", "guest", "general"].includes(
        i.category,
      )
        ? i.category
        : "general",
      title: String(i.title ?? "Insight").slice(0, 200),
      body: String(i.body ?? "").slice(0, 1000),
      severity: ["info", "positive", "warning", "critical"].includes(i.severity)
        ? i.severity
        : "info",
      data: {},
    }));

    if (rows.length > 0) {
      const { error } = await supabase.from("ai_insights").insert(rows);
      if (error) throw error;
    }
    return { count: rows.length };
  });
