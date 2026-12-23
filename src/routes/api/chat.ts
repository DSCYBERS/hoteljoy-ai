import { createFileRoute } from "@tanstack/react-router";
import { convertToModelMessages, streamText, type UIMessage } from "ai";
import { AI_MODEL, aiApiKey, createAiProvider } from "@/lib/ai-gateway.server";
import { normalizeSupabaseUrl } from "@/integrations/supabase/url";
import { neonSql } from "@/lib/neon-db.server";
import { formatAiUserContext, getAiUserContext } from "@/lib/ai-context.server";
import { getUserOpenRouterKey } from "@/lib/ai-credentials.server";
import { resolveVerifiedChatCaller } from "@/lib/chat-auth.server";
import { supabaseAdmin } from "@/integrations/supabase/client.server";

const SYSTEM_PROMPT = `You are the AI Hotel Manager for AI Hotel OS.
You help hotel staff with daily operations: occupancy analysis, revenue suggestions,
staff recommendations, guest complaint analysis, and dashboard summaries.

You have access to live hotel operations context and the signed-in user's authorized
workspace context (role, permissions, and recent activity). Treat both as context,
not as permission to bypass application authorization.

Guidelines:
- Write like a calm, experienced hotel operations consultant: precise, useful, and professional.
- Start with the direct answer or recommendation. Do not begin with greetings, filler, or "As an AI".
- When useful, structure the response as a short conclusion followed by headings such as "Recommendation", "Why", and "Next step".
- Keep normal answers under 250 words, use up to 6 bullets, and avoid markdown tables.
- Clearly label facts from live data, estimates/forecasts, and recommendations. Never invent missing figures.
- For forecasts, state the time horizon and key assumption in one sentence.
- For staff, pricing, or guest decisions, give one recommended action first, followed by the main risk or dependency.
- Never reveal passwords, API keys, secrets, or unnecessary personal data.
- Never claim an action was completed unless an authorized application tool actually completed it.
- Be concise and executive. Lead with the number or recommendation.
- Currency is INR. Use "₹" symbol.
- When asked to predict occupancy, use recent trends; state your assumption.
- When asked for staff or pricing recommendations, give a specific action, not options.
- Format lists as short bullets. Use markdown.`;

export const Route = createFileRoute("/api/chat")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        const authResult = await resolveVerifiedChatCaller(request);
        if (!authResult.ok) {
          return new Response(authResult.message, { status: authResult.status });
        }

        const { userId, email: tokenEmail, name: tokenName, role: tokenRole } = authResult.caller;
        const SUPABASE_URL = normalizeSupabaseUrl(process.env.SUPABASE_URL);
        const SUPABASE_SECRET_KEY =
          process.env.SUPABASE_SECRET_KEY || process.env.SUPABASE_SERVICE_ROLE_KEY;
        const AI_KEY = (await getUserOpenRouterKey(userId)) ?? aiApiKey();
        if (!SUPABASE_URL || !SUPABASE_SECRET_KEY) {
          return new Response("Server not configured", { status: 500 });
        }
        if (!AI_KEY) {
          return new Response("AI is not configured. Set GEMINI_API_KEY.", { status: 500 });
        }

        const supabase = supabaseAdmin;

        let body: { messages?: UIMessage[]; conversationId?: string };
        try {
          body = await request.json();
        } catch {
          return new Response("Invalid body", { status: 400 });
        }
        const messages = Array.isArray(body.messages) ? body.messages : [];
        const conversationId = body.conversationId;

        const userContext = await getAiUserContext({
          supabase,
          userId,
          email: tokenEmail,
          name: tokenName,
          authRole: tokenRole,
        });

        // Verify the conversation belongs to the user
        if (conversationId) {
          const conv = await neonSql`
            select id from public.ai_conversations
            where id = ${conversationId}::uuid and user_id = ${userId}
            limit 1
          `;
          if (!conv[0]) return new Response("Forbidden", { status: 403 });
        }

        // Fetch live context to inject as a system message
        const [roomsRes, payRes, complaintsRes, maintRes, otaRes, parityRes] = await Promise.all([
          supabase.from("rooms").select("status"),
          supabase.from("payments").select("amount").eq("status", "completed").gte("created_at", `${new Date().toISOString().slice(0,10)}T00:00:00Z`),
          supabase.from("complaints").select("subject, severity, status").in("status", ["open","investigating"]).limit(10),
          supabase.from("maintenance_tickets").select("title, priority").in("status", ["open","in_progress"]).limit(10),
          supabase.from("ota_connections").select("label, status, health, commission_pct"),
          supabase.from("ota_rate_parity_checks").select("status, delta_pct").eq("status", "mismatch").limit(5),
        ]);
        const rooms = roomsRes.data ?? [];
        const occ = rooms.filter((r: any) => r.status === "occupied").length;
        const total = rooms.length;
        const occPct = total > 0 ? Math.round((occ / total) * 100) : 0;
        const todayRev = (payRes.data ?? []).reduce((s: number, p: any) => s + Number(p.amount || 0), 0);
        const otaConns = otaRes.data ?? [];
        const parityMismatches = parityRes.data ?? [];

        const contextSystem = `${formatAiUserContext(userContext)}

LIVE HOTEL & DISTRIBUTION CONTEXT (as of ${new Date().toISOString()}):
- Occupancy: ${occPct}% (${occ}/${total} rooms occupied)
- Today's revenue: ₹${todayRev.toFixed(0)}
- Distribution Channels: ${otaConns.map((c: any) => `${c.label} (${c.status}, ${c.health})`).join(", ") || "Direct booking engine only"}
- Rate Parity Issues: ${parityMismatches.length > 0 ? `${parityMismatches.length} channel mismatch alerts detected` : "All channels in parity"}
- Open complaints: ${(complaintsRes.data ?? []).map((c: any) => `[${c.severity}] ${c.subject}`).join("; ") || "none"}
- Open maintenance: ${(maintRes.data ?? []).map((m: any) => `[${m.priority}] ${m.title}`).join("; ") || "none"}`;

        const gateway = createAiProvider(AI_KEY);
        const model = gateway(AI_MODEL);

        const result = streamText({
          model,
          // Keep requests within normal OpenRouter key limits. Without an
          // explicit budget some providers advertise a 65k token ceiling,
          // which can exceed a user's remaining credits before generation.
          maxOutputTokens: 2048,
          temperature: 0.35,
          system: `${SYSTEM_PROMPT}\n\n${contextSystem}`,
          messages: await convertToModelMessages(messages),
        });

        // Persist the last user message immediately (best effort)
        const lastUser = [...messages].reverse().find((m) => m.role === "user");
        if (conversationId && lastUser) {
          await neonSql`
            insert into public.ai_messages (conversation_id, role, content)
            values (${conversationId}::uuid, 'user', ${JSON.stringify(lastUser)}::jsonb)
          `;
        }

        return result.toUIMessageStreamResponse({
          originalMessages: messages,
          onError: (error) => {
            const message = String((error as any)?.message ?? error);
            if (message.includes("more credits") || message.includes("statusCode: 402") || message.includes("402") || message.includes("429")) {
              return "Gemini quota or rate limit reached for this request. Check your Gemini API key or save a personal key in Settings → AI Manager provider.";
            }
            return "AI Manager could not complete this request. Please try again shortly.";
          },
          onFinish: async ({ messages: finalMessages }) => {
            if (!conversationId) return;
            const assistant = [...finalMessages].reverse().find((m) => m.role === "assistant");
            if (assistant) {
              await neonSql`
                insert into public.ai_messages (conversation_id, role, content)
                values (${conversationId}::uuid, 'assistant', ${JSON.stringify(assistant)}::jsonb)
              `;
              await neonSql`
                update public.ai_conversations set updated_at = now()
                where id = ${conversationId}::uuid
              `;
            }
          },
        });
      },
    },
  },
});
