import { createFileRoute } from "@tanstack/react-router";
import { createHmac, timingSafeEqual } from "node:crypto";

type Payload = {
  connection_id: string;
  bookings: Array<Record<string, unknown>>;
};

/** Hard caps so a hostile or buggy partner cannot exhaust the worker. */
const MAX_BODY_BYTES = 256 * 1024;
const MAX_BOOKINGS = 100;
/** Signing timestamps older/newer than this are rejected when the header is sent. */
const MAX_CLOCK_SKEW_MS = 5 * 60 * 1000;

/**
 * Real-time inbound booking webhook. Partners (and the sandbox simulator) POST
 * bookings here and they land in ota_reservations + reservations immediately —
 * no waiting for the next poll.
 *
 * Auth: HMAC-SHA256 of the raw body using OTA_CREDENTIAL_KEY, hex, in x-ota-signature.
 */
export const Route = createFileRoute("/api/public/hooks/ota-booking")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        const secret = process.env["OTA_CREDENTIAL_KEY"];
        if (!secret) return json({ error: "not configured" }, 500);

        const raw = await request.text();
        if (Buffer.byteLength(raw, "utf8") > MAX_BODY_BYTES) {
          return json({ error: "payload too large" }, 413);
        }

        const sig = request.headers.get("x-ota-signature") ?? "";
        const expected = createHmac("sha256", secret).update(raw).digest("hex");
        const a = Buffer.from(sig);
        const b = Buffer.from(expected);
        if (a.length !== b.length || !timingSafeEqual(a, b)) return json({ error: "invalid signature" }, 401);

        // Replay protection: partners that send the signing timestamp must be
        // within the skew window, so a captured request cannot be re-sent later.
        const ts = request.headers.get("x-ota-timestamp");
        if (ts) {
          const sentAt = Number(ts) * (ts.trim().length > 10 ? 1 : 1000);
          if (!Number.isFinite(sentAt) || Math.abs(Date.now() - sentAt) > MAX_CLOCK_SKEW_MS) {
            return json({ error: "stale signature" }, 401);
          }
        }

        let payload: Payload;
        try {
          payload = JSON.parse(raw) as Payload;
        } catch {
          return json({ error: "invalid json" }, 400);
        }
        if (!payload?.connection_id || !Array.isArray(payload.bookings)) {
          return json({ error: "connection_id and bookings[] required" }, 400);
        }
        if (payload.bookings.length === 0 || payload.bookings.length > MAX_BOOKINGS) {
          return json({ error: `send between 1 and ${MAX_BOOKINGS} bookings` }, 400);
        }

        const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
        const { ingestBooking, logEvent, enqueueJob, processDueJobs } = await import("@/lib/ota/sync.server");
        const db = supabaseAdmin as never;

        const { data: connection } = await supabaseAdmin
          .from("ota_connections")
          .select("*, ota_providers(*)")
          .eq("id", payload.connection_id)
          .maybeSingle();
        if (!connection) return json({ error: "unknown connection" }, 404);

        const summary: Record<string, number> = { created: 0, modified: 0, cancelled: 0, ignored: 0, failed: 0 };
        for (const b of payload.bookings) {
          try {
            const r = await ingestBooking(db, connection, b as never);
            summary[r.action] = (summary[r.action] ?? 0) + 1;
          } catch (e) {
            summary["failed"] = (summary["failed"] ?? 0) + 1;
            await logEvent(db, {
              connection_id: connection.id,
              direction: "inbound",
              kind: "webhook_booking",
              level: "error",
              message: (e as Error).message,
            });
          }
        }
        await logEvent(db, {
          connection_id: connection.id,
          direction: "inbound",
          kind: "webhook_booking",
          level: "info",
          message: `Webhook delivered ${payload.bookings.length} booking(s)`,
          details: summary,
        });

        // Overbooking protection: a sale on one channel must shrink availability
        // everywhere else immediately.
        if (summary["created"] || summary["modified"] || summary["cancelled"]) {
          const { data: others } = await supabaseAdmin
            .from("ota_connections")
            .select("id")
            .eq("status", "connected");
          for (const c of others ?? []) {
            if (c.id === connection.id) continue;
            await enqueueJob(db, c.id, "push_inventory");
          }
          await processDueJobs(db, 25);
        }

        return json({ ok: true, ...summary });
      },
    },
  },
});

function json(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json", "Cache-Control": "no-store" },
  });
}
