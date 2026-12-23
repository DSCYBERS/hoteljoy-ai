import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { z } from "zod";
import { generateText } from "ai";
import { AI_MODEL, aiApiKey, createAiProvider } from "./ai-gateway.server";
import { neonSql } from "./neon-db.server";
import { encryptAiKey, getUserOpenRouterKey, maskAiKey } from "./ai-credentials.server";

export const getAiProviderSettings = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const key = await getUserOpenRouterKey(context.authSession.user.id);
    return { configured: Boolean(key), maskedKey: maskAiKey(key), provider: "Gemini" as const };
  });

export const saveAiProviderSettings = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .validator((d) => z.object({ openrouterKey: z.string().trim().min(20).max(300) }).parse(d))
  .handler(async ({ data, context }) => {
    await neonSql`
      insert into public.ai_user_settings (user_id, openrouter_key_ciphertext, updated_at)
      values (${context.authSession.user.id}, ${encryptAiKey(data.openrouterKey)}, now())
      on conflict (user_id) do update set openrouter_key_ciphertext = excluded.openrouter_key_ciphertext, updated_at = now()
    `;
    return { configured: true, maskedKey: maskAiKey(data.openrouterKey), provider: "Gemini" as const };
  });

export const clearAiProviderSettings = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    await neonSql`delete from public.ai_user_settings where user_id = ${context.authSession.user.id}`;
    return { configured: false, maskedKey: null, provider: "Gemini" as const };
  });

// Get or create the user's single AI Manager conversation.
export const getOrCreateConversation = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const userId = context.authSession.user.id;
    const existing = await neonSql`
      select id from public.ai_conversations
      where user_id = ${userId}
      order by updated_at desc limit 1
    `;
    if (existing[0]) return { id: String(existing[0].id) };
    const created = await neonSql`
      insert into public.ai_conversations (user_id, title)
      values (${userId}, 'AI Manager')
      returning id
    `;
    return { id: String(created[0].id) };
  });

export const loadConversationMessages = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .validator((d) => z.object({ conversationId: z.string().uuid() }).parse(d))
  .handler(async ({ data, context }) => {
    const owner = await neonSql`
      select id from public.ai_conversations
      where id = ${data.conversationId}::uuid and user_id = ${context.authSession.user.id}
      limit 1
    `;
    if (!owner[0]) throw new Error("Forbidden");
    const rows = await neonSql`
      select id, role, content, created_at
      from public.ai_messages
      where conversation_id = ${data.conversationId}::uuid
      order by created_at asc
    `;
    return rows;
  });

export const clearConversation = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .validator((d) => z.object({ conversationId: z.string().uuid() }).parse(d))
  .handler(async ({ data, context }) => {
    const owner = await neonSql`
      select id from public.ai_conversations
      where id = ${data.conversationId}::uuid and user_id = ${context.authSession.user.id}
      limit 1
    `;
    if (!owner[0]) throw new Error("Forbidden");
    await neonSql`delete from public.ai_messages where conversation_id = ${data.conversationId}::uuid`;
    await neonSql`update public.ai_conversations set updated_at = now() where id = ${data.conversationId}::uuid`;
    return { ok: true };
  });

// Generate daily executive insights via the AI provider and cache them in ai_insights.
export const generateDailyInsights = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { supabase } = context;
    const today = new Date().toISOString().slice(0, 10);

    // Delete any existing insights for today (fresh regeneration)
    await neonSql`delete from public.ai_insights where for_date = ${today}::date`;

    // Pull recent aggregates for context
    const [rooms, payments, complaints, maintenance] = await Promise.all([
      supabase.from("rooms").select("status"),
      supabase.from("payments").select("amount, created_at").eq("status", "completed").gte("created_at", `${new Date(Date.now() - 7 * 86400000).toISOString()}`),
      supabase.from("complaints").select("subject, severity, status, created_at").order("created_at", { ascending: false }).limit(20),
      supabase.from("maintenance_tickets").select("title, priority, status").in("status", ["open", "in_progress"]),
    ]);

    const totalRooms = rooms.data?.length ?? 0;
    const occ = (rooms.data ?? []).filter((r: any) => r.status === "occupied").length;
    const occPct = totalRooms > 0 ? Math.round((occ / totalRooms) * 100) : 0;
    const weekRev = (payments.data ?? []).reduce((s: number, p: any) => s + Number(p.amount || 0), 0);

    const key = aiApiKey();
    if (!key) throw new Error("AI is not configured. Set GEMINI_API_KEY.");
    const gateway = createAiProvider(key);
    const model = gateway(AI_MODEL);

    const prompt = `You are the AI hotel manager. Generate 4 concise executive insights for today (${today}) as a JSON array only, no prose.
Each item: {"category":"revenue|occupancy|staff|operations|guest|general","title":"...","body":"1-2 sentences with a specific recommendation","severity":"info|positive|warning|critical"}.

Current signals:
- Occupancy: ${occPct}% (${occ}/${totalRooms} rooms)
- Last 7 days revenue: INR ${weekRev.toFixed(0)}
- Open maintenance tickets: ${maintenance.data?.length ?? 0}
- Recent complaints: ${(complaints.data ?? []).slice(0, 5).map((c: any) => `[${c.severity}] ${c.subject}`).join("; ") || "none"}

Return ONLY the JSON array.`;

    const { text } = await generateText({ model, prompt });

    let items: Array<{ category: string; title: string; body: string; severity: string }> = [];
    try {
      const cleaned = text.trim().replace(/^```json\s*/i, "").replace(/```\s*$/i, "");
      items = JSON.parse(cleaned);
      if (!Array.isArray(items)) items = [];
    } catch {
      items = [{ category: "general", title: "AI Insight", body: text.slice(0, 500), severity: "info" }];
    }

    const rows = items.slice(0, 6).map((i) => ({
      for_date: today,
      category: ["revenue","occupancy","staff","operations","guest","general"].includes(i.category) ? i.category : "general",
      title: String(i.title ?? "Insight").slice(0, 200),
      body: String(i.body ?? "").slice(0, 1000),
      severity: ["info","positive","warning","critical"].includes(i.severity) ? i.severity : "info",
      data: {},
    }));

    if (rows.length > 0) {
      for (const row of rows) {
        await neonSql`
          insert into public.ai_insights (for_date, category, title, body, severity, data)
          values (${row.for_date}::date, ${row.category}, ${row.title}, ${row.body}, ${row.severity}, ${JSON.stringify(row.data)}::jsonb)
        `;
      }
    }
    return { count: rows.length };
  });
