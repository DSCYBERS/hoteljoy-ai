import { createFileRoute } from "@tanstack/react-router";
import { createClient } from "@supabase/supabase-js";
import { convertToModelMessages, streamText, type UIMessage } from "ai";
import { createLovableAiGatewayProvider } from "@/lib/ai-gateway.server";
import type { Database } from "@/integrations/supabase/types";

const SYSTEM_PROMPT = `You are the AI Hotel Manager for AI Hotel OS.
You help hotel staff with daily operations: occupancy analysis, revenue suggestions,
staff recommendations, guest complaint analysis, and dashboard summaries.

You have access to live hotel operations context (occupancy, today's revenue,
housekeeping status, maintenance alerts, complaints) that is included in the user's
messages when relevant.

Guidelines:
- Be concise and executive. Lead with the number or recommendation.
- Currency is INR. Use "₹" symbol.
- When asked to predict occupancy, use recent trends; state your assumption.
- When asked for staff or pricing recommendations, give a specific action, not options.
- Format lists as short bullets. Use markdown.`;

export const Route = createFileRoute("/api/chat")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        const authHeader = request.headers.get("authorization");
        if (!authHeader?.startsWith("Bearer ")) {
          return new Response("Unauthorized", { status: 401 });
        }
        const token = authHeader.slice(7);

        const SUPABASE_URL = process.env.SUPABASE_URL;
        const SUPABASE_PUBLISHABLE_KEY = process.env.SUPABASE_PUBLISHABLE_KEY;
        const LOVABLE_API_KEY = process.env.LOVABLE_API_KEY;
        if (!SUPABASE_URL || !SUPABASE_PUBLISHABLE_KEY) {
          return new Response("Server not configured", { status: 500 });
        }
        if (!LOVABLE_API_KEY) {
          return new Response("Missing LOVABLE_API_KEY", { status: 500 });
        }

        const supabase = createClient<Database>(SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY, {
          global: { headers: { Authorization: `Bearer ${token}` } },
          auth: { persistSession: false, autoRefreshToken: false, storage: undefined },
        });
        const { data: userRes, error: userErr } = await supabase.auth.getUser(token);
        if (userErr || !userRes.user) return new Response("Unauthorized", { status: 401 });
        const userId = userRes.user.id;

        let body: { messages?: UIMessage[]; conversationId?: string };
        try {
          body = await request.json();
        } catch {
          return new Response("Invalid body", { status: 400 });
        }
        const messages = Array.isArray(body.messages) ? body.messages : [];
        const conversationId = body.conversationId;

        // Verify the conversation belongs to the user
        if (conversationId) {
          const { data: conv } = await supabase
            .from("ai_conversations").select("id").eq("id", conversationId).eq("user_id", userId).maybeSingle();
          if (!conv) return new Response("Forbidden", { status: 403 });
        }

        // Fetch live context to inject as a system message
        const [roomsRes, payRes, complaintsRes, maintRes] = await Promise.all([
          supabase.from("rooms").select("status"),
          supabase.from("payments").select("amount").eq("status", "completed").gte("created_at", `${new Date().toISOString().slice(0,10)}T00:00:00Z`),
          supabase.from("complaints").select("subject, severity, status").in("status", ["open","investigating"]).limit(10),
          supabase.from("maintenance_tickets").select("title, priority").in("status", ["open","in_progress"]).limit(10),
        ]);
        const rooms = roomsRes.data ?? [];
        const occ = rooms.filter((r: any) => r.status === "occupied").length;
        const total = rooms.length;
        const occPct = total > 0 ? Math.round((occ / total) * 100) : 0;
        const todayRev = (payRes.data ?? []).reduce((s: number, p: any) => s + Number(p.amount || 0), 0);

        const contextSystem = `LIVE HOTEL CONTEXT (as of ${new Date().toISOString()}):
- Occupancy: ${occPct}% (${occ}/${total} rooms occupied)
- Today's revenue: ₹${todayRev.toFixed(0)}
- Open complaints: ${(complaintsRes.data ?? []).map((c: any) => `[${c.severity}] ${c.subject}`).join("; ") || "none"}
- Open maintenance: ${(maintRes.data ?? []).map((m: any) => `[${m.priority}] ${m.title}`).join("; ") || "none"}`;

        const gateway = createLovableAiGatewayProvider(LOVABLE_API_KEY);
        const model = gateway("google/gemini-3-flash-preview");

        const result = streamText({
          model,
          system: `${SYSTEM_PROMPT}\n\n${contextSystem}`,
          messages: convertToModelMessages(messages),
        });

        // Persist the last user message immediately (best effort)
        const lastUser = [...messages].reverse().find((m) => m.role === "user");
        if (conversationId && lastUser) {
          await supabase.from("ai_messages").insert({
            conversation_id: conversationId,
            role: "user",
            content: lastUser as any,
          });
        }

        return result.toUIMessageStreamResponse({
          originalMessages: messages,
          onFinish: async ({ messages: finalMessages }) => {
            if (!conversationId) return;
            const assistant = [...finalMessages].reverse().find((m) => m.role === "assistant");
            if (assistant) {
              await supabase.from("ai_messages").insert({
                conversation_id: conversationId,
                role: "assistant",
                content: assistant as any,
              });
              await supabase.from("ai_conversations").update({ updated_at: new Date().toISOString() }).eq("id", conversationId);
            }
          },
        });
      },
    },
  },
});
