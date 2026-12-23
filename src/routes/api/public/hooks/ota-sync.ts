import { createFileRoute } from "@tanstack/react-router";
import { createHash, timingSafeEqual } from "node:crypto";

/**
 * Cron drain endpoint. Called every minute by pg_cron.
 * Queues recurring work for every connected channel, then drains all due jobs —
 * this is what makes retry backoff actually fire without a human clicking "retry".
 */
export const Route = createFileRoute("/api/public/hooks/ota-sync")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        const configuredSecret = process.env["OTA_SYNC_CRON_SECRET"];
        const suppliedSecret = request.headers.get("x-ota-cron-secret") ?? "";
        const expected = configuredSecret ? createHash("sha256").update(configuredSecret).digest() : null;
        const supplied = createHash("sha256").update(suppliedSecret).digest();
        if (!expected || !timingSafeEqual(expected, supplied)) {
          return new Response(JSON.stringify({ error: "unauthorized" }), {
            status: 401,
            headers: { "Content-Type": "application/json" },
          });
        }
        const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
        const { scheduleRecurring, processDueJobs } = await import("@/lib/ota/sync.server");
        try {
          const scheduled = await scheduleRecurring(supabaseAdmin as never);
          const drained = await processDueJobs(supabaseAdmin as never, 50);
          return new Response(JSON.stringify({ ok: true, scheduled, drained }), {
            headers: { "Content-Type": "application/json" },
          });
        } catch (e) {
          return new Response(JSON.stringify({ ok: false, error: (e as Error).message }), {
            status: 500,
            headers: { "Content-Type": "application/json" },
          });
        }
      },
    },
  },
});
