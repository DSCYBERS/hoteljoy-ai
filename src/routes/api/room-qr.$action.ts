import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod";
import { supabaseAdmin } from "@/integrations/supabase/client.server";
import { neonSql } from "@/lib/neon-db.server";
import {
  buildClearGuestCookieHeader,
  buildGuestCookieHeader,
  resolveVerifiedGuestSession,
} from "@/lib/room-qr/guest-session.server";
import {
  getVerifiedPortalState,
  placeGuestRoomOrder,
  resolveQrPreview,
  sendGuestChatMessage,
  submitDigitalCheckout,
  submitGuestServiceRequest,
  verifyStayAndCreateSession,
} from "@/lib/room-qr/guest-portal.server";

function json(data: unknown, status = 200, extraHeaders?: Record<string, string>) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { "content-type": "application/json", ...extraHeaders },
  });
}

function getClientIp(request: Request): string {
  return (
    request.headers.get("cf-connecting-ip") ||
    request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
    "unknown"
  );
}

export const Route = createFileRoute("/api/room-qr/$action")({
  server: {
    handlers: {
      GET: async ({ request, params }) => {
        const action = params.action;
        const url = new URL(request.url);
        const cookieHeader = request.headers.get("cookie");

        try {
          if (action === "preview") {
            const code = url.searchParams.get("code")?.trim() || "";
            if (!code) return json({ error: "Missing room QR code." }, 400);
            const preview = await resolveQrPreview({
              publicCode: code,
              userAgent: request.headers.get("user-agent"),
              clientIp: getClientIp(request),
            });
            if (preview.status !== "OK") {
              return json({ preview, verified: false, portal: null }, preview.status === "DISABLED" ? 403 : 404);
            }
            const verified = await resolveVerifiedGuestSession({
              cookieHeader,
              supabase: supabaseAdmin,
              expectedQrCodeId: preview.qr.id,
            });
            const portal = verified ? await getVerifiedPortalState(verified) : null;
            return json({ preview, verified: Boolean(verified), portal });
          }

          if (action === "state") {
            const verified = await resolveVerifiedGuestSession({
              cookieHeader,
              supabase: supabaseAdmin,
            });
            if (!verified) return json({ error: "Stay verification required." }, 401);
            const portal = await getVerifiedPortalState(verified);
            return json({ portal });
          }

          return json({ error: "Unknown action." }, 404);
        } catch (err: any) {
          return json({ error: err?.message || "Request failed." }, 500);
        }
      },

      POST: async ({ request, params }) => {
        const action = params.action;
        const cookieHeader = request.headers.get("cookie");

        let body: any = {};
        try {
          body = await request.json();
        } catch {
          body = {};
        }

        try {
          if (action === "verify") {
            const input = z
              .object({
                code: z.string().min(6).max(128),
                verifier: z.string().trim().min(2).max(120),
                language: z.string().max(12).optional(),
              })
              .parse(body);

            const session = await verifyStayAndCreateSession({
              publicCode: input.code,
              verifier: input.verifier,
              language: input.language,
              clientIp: getClientIp(request),
            });
            return json(
              { ok: true, guestName: session.guestName, roomNumber: session.roomNumber },
              200,
              { "set-cookie": buildGuestCookieHeader(session.signedToken, session.maxAgeSeconds) },
            );
          }

          if (action === "logout") {
            const verified = await resolveVerifiedGuestSession({ cookieHeader });
            if (verified) {
              await neonSql`
                update public.guest_access_sessions set is_active = false where id = ${verified.sessionId}::uuid
              `;
            }
            return json({ ok: true }, 200, { "set-cookie": buildClearGuestCookieHeader() });
          }

          const verified = await resolveVerifiedGuestSession({
            cookieHeader,
            supabase: supabaseAdmin,
          });
          if (!verified) {
            return json({ error: "Stay verification expired or missing. Please verify your room stay again." }, 401);
          }

          if (action === "order") {
            const input = z
              .object({
                items: z
                  .array(
                    z.object({
                      itemId: z.string().uuid(),
                      quantity: z.number().int().min(1).max(50),
                      modifiers: z.array(z.string()).optional(),
                      specialInstructions: z.string().max(300).optional(),
                    }),
                  )
                  .min(1),
                paymentMode: z.enum(["ROOM_CHARGE", "PAY_NOW_UPI", "PAY_NOW_CARD"]).default("ROOM_CHARGE"),
                deliveryInstructions: z.string().max(300).optional(),
                idempotencyKey: z.string().min(6).max(128),
              })
              .parse(body);
            const result = await placeGuestRoomOrder({ guest: verified, ...input });
            return json(result, 200);
          }

          if (action === "request") {
            const input = z
              .object({
                title: z.string().trim().min(2).max(160),
                description: z.string().max(800).optional(),
                category: z
                  .enum(["HOUSEKEEPING", "MAINTENANCE", "CONCIERGE", "LUGGAGE", "WAKE_UP", "MINIBAR", "WIFI_IT", "CHECKOUT", "OTHER"])
                  .optional(),
              })
              .parse(body);
            const req = await submitGuestServiceRequest({ guest: verified, ...input });
            return json({ request: req }, 200);
          }

          if (action === "chat") {
            const input = z
              .object({
                content: z.string().trim().min(1).max(1500),
                language: z.string().max(12).optional(),
              })
              .parse(body);
            const res = await sendGuestChatMessage({ guest: verified, ...input });
            return json(res, 200);
          }

          if (action === "checkout") {
            const input = z
              .object({
                overallRating: z.number().int().min(1).max(5).optional(),
                cleanlinessRating: z.number().int().min(1).max(5).optional(),
                diningRating: z.number().int().min(1).max(5).optional(),
                wifiRating: z.number().int().min(1).max(5).optional(),
                comment: z.string().max(1000).optional(),
                notes: z.string().max(400).optional(),
              })
              .parse(body);
            const res = await submitDigitalCheckout({ guest: verified, ...input });
            return json(res, 200);
          }

          return json({ error: "Unknown action." }, 404);
        } catch (err: any) {
          const msg = err?.message || "Action failed.";
          const status = /too many|rate/i.test(msg) ? 429 : /invalid|not found|did not match|empty/i.test(msg) ? 400 : 500;
          return json({ error: msg }, status);
        }
      },
    },
  },
});
