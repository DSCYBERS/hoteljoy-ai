// Payment gateway webhook endpoint.
// Public route (no session auth) — gateway webhooks POST here.
// Signature verification is performed by the gateway adapter using decrypted
// credentials from payment_gateway_credentials. Sandbox mode accepts all
// webhooks for development.
// !!! WARNING !!! Sandbox mode does NOT process real money.

import { createFileRoute } from "@tanstack/react-router";
import { createClient } from "@supabase/supabase-js";
import type { Database } from "@/integrations/supabase/types";
import {
  recordPaymentEventInternal,
  processPaymentEventInternal,
  resolveGatewayCredentials,
} from "@/lib/payment.functions";
import {
  defaultGateway,
  type GatewayName,
  getGateway,
  registeredGatewaySlugs,
  type PaymentGateway,
} from "@/lib/payment.gateway.server";

export const Route = createFileRoute("/api/payments/webhook")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        // Read raw body for signature verification.
        const rawBody = await request.text();
        const signature =
          request.headers.get("x-payment-signature") ??
          request.headers.get("razorpay-signature") ??
          request.headers.get("stripe-signature") ??
          null;

        // Use service-role client so credential lookup and webhook processing
        // bypass RLS.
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

        // Try each configured gateway's credentials to verify the signature.
        // Real gateways (razorpay/stripe) throw when credentials are missing or
        // the signature is invalid; sandbox always validates (dev only).
        // Sandbox is the default; real gateways take precedence when verified.
        let gateway: PaymentGateway = defaultGateway();
        let event: {
          gatewayEventId: string;
          eventType: string;
          payload: Record<string, unknown>;
          signatureValid: boolean;
        } | null = null;

        for (const slug of registeredGatewaySlugs()) {
          if (slug === "sandbox") continue; // sandbox is the default fallback
          const gw = getGateway(slug);
          const credentials = await resolveGatewayCredentials(supabase, slug, "test");
          try {
            event = await gw.verifyWebhookSignature(rawBody, signature, credentials);
            gateway = gw;
            break;
          } catch {
            // Invalid signature or misconfigured — try the next gateway.
            continue;
          }
        }

        if (!event) {
          event = await gateway.verifyWebhookSignature(rawBody, signature, {});
        }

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
