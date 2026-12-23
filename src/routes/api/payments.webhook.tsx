// Payment gateway webhook endpoint.
// Public route (no session auth) — gateway webhooks POST here.
// Signature verification is fail-closed via handlePaymentWebhook: unverified
// payloads return HTTP 401 and never fall back to sandbox in production.

import { createFileRoute } from "@tanstack/react-router";
import { normalizeSupabaseUrl } from "@/integrations/supabase/url";
import {
  recordPaymentEventInternal,
  processPaymentEventInternal,
  resolveGatewayCredentials,
} from "@/lib/payment.functions";

export const Route = createFileRoute("/api/payments/webhook")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        const supabaseUrl = normalizeSupabaseUrl(process.env["SUPABASE_URL"]);
        const supabaseSecretKey =
          process.env["SUPABASE_SECRET_KEY"] || process.env["SUPABASE_SERVICE_ROLE_KEY"];

        if (!supabaseUrl || !supabaseSecretKey) {
          return new Response(JSON.stringify({ error: "Server not configured" }), {
            status: 500,
            headers: { "content-type": "application/json" },
          });
        }

        const [{ supabaseAdmin }, { handlePaymentWebhook }] = await Promise.all([
          import("@/integrations/supabase/client.server"),
          import("@/lib/payment.webhook.server"),
        ]);

        return handlePaymentWebhook(request, supabaseAdmin, {
          resolveCredentials: resolveGatewayCredentials,
          recordEvent: (supabase, data) => recordPaymentEventInternal(supabase, data as never),
          processEvent: processPaymentEventInternal,
        });
      },
    },
  },
});
