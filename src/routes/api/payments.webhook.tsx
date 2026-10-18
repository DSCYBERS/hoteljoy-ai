// Payment gateway webhook endpoint.
// Public route (no session auth) — gateway webhooks POST here.
// Signature verification is performed by the gateway adapter; sandbox mode accepts
// all webhooks for development. In production, replace the adapter with a real
// gateway and enforce signature validation.
// !!! WARNING !!! Sandbox mode does NOT process real money.

import { createFileRoute } from "@tanstack/react-router";
import { createClient } from "@supabase/supabase-js";
import type { Database } from "@/integrations/supabase/types";
import { recordPaymentEventInternal, processPaymentEventInternal } from "@/lib/payment.functions";
import { defaultGateway, type PaymentGateway } from "@/lib/payment.gateway.server";

export const Route = createFileRoute("/api/payments/webhook")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        // Read raw body for signature verification.
        const rawBody = await request.text();
        const signature =
          request.headers.get("x-payment-signature") ??
          request.headers.get("razorpay-signature") ??
          null;

        const gateway: PaymentGateway = defaultGateway();
        let event;
        try {
          event = await gateway.verifyWebhook(rawBody, signature);
        } catch (err) {
          return new Response(JSON.stringify({ error: "Invalid webhook signature" }), {
            status: 400,
            headers: { "content-type": "application/json" },
          });
        }

        // Use service-role client so webhook processing bypasses RLS.
        const SUPABASE_URL = process.env.SUPABASE_URL;
        const SUPABASE_SERVICE_ROLE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY;
        if (!SUPABASE_URL || !SUPABASE_SERVICE_ROLE_KEY) {
          return new Response(JSON.stringify({ error: "Server not configured" }), {
            status: 500,
            headers: { "content-type": "application/json" },
          });
        }

        const supabase = createClient<Database>(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, {
          auth: { persistSession: false, autoRefreshToken: false, storage: undefined },
        });

        // Derive the payment order id from the gateway payload when available.
        const payload = (event.payload as Record<string, unknown>) ?? {};
        const paymentOrderId =
          (payload["payment_order_id"] as string) ??
          (payload["order_id"] as string) ??
          (payload["reference"] as string) ??
          null;

        if (!paymentOrderId) {
          return new Response(
            JSON.stringify({ error: "Unable to resolve payment order from webhook" }),
            {
              status: 400,
              headers: { "content-type": "application/json" },
            },
          );
        }

        // Idempotent record of the raw event.
        const idempotencyKey = `webhook:${event.gatewayEventId}`;
        const recorded = await recordPaymentEventInternal(supabase, {
          payment_order_id: paymentOrderId,
          gateway: gateway.name,
          event_type: event.eventType,
          gateway_event_id: event.gatewayEventId,
          idempotency_key: idempotencyKey,
          payload,
          signature_valid: event.signatureValid,
          actor_id: "system",
        } as never);

        // Process the event (updates order status) unless it was a duplicate.
        if (!recorded.idempotent) {
          await processPaymentEventInternal(supabase, recorded.id, "system");
        }

        return new Response(JSON.stringify({ received: true, idempotent: recorded.idempotent }), {
          status: 200,
          headers: { "content-type": "application/json" },
        });
      },
    },
  },
});
