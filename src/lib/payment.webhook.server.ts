import type { SupabaseClient } from "@supabase/supabase-js";
import crypto from "node:crypto";
import type { Database } from "@/integrations/supabase/types";
import {
  defaultGateway,
  getGateway,
  registeredGatewaySlugs,
  type GatewayName,
  type PaymentGateway,
  type WebhookEvent,
} from "./payment.gateway.server";

export interface PaymentWebhookDeps {
  resolveCredentials: (
    supabase: SupabaseClient<Database>,
    gateway: GatewayName,
  ) => Promise<Record<string, string>>;
  recordEvent: (
    supabase: SupabaseClient<Database>,
    data: {
      payment_order_id: string;
      gateway: string;
      event_type: string;
      gateway_event_id: string;
      idempotency_key: string;
      payload: Record<string, unknown>;
      signature_valid: boolean;
      actor_id: string;
    },
  ) => Promise<{ id: string; idempotent: boolean }>;
  processEvent: (supabase: SupabaseClient<Database>, eventId: string, actorId: string) => Promise<unknown>;
}

function jsonResponse(body: Record<string, unknown>, status: number): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "content-type": "application/json" },
  });
}

function constantTimeMatch(a: string, b: string): boolean {
  const bufA = Buffer.from(a);
  const bufB = Buffer.from(b);
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}

/**
 * Verifies and processes an incoming payment gateway webhook.
 * Fail-closed: rejects unverified webhooks with HTTP 401. Never falls back to
 * SandboxGateway in production or without explicit opt-in in non-production.
 */
export async function handlePaymentWebhook(
  request: Request,
  supabase: SupabaseClient<Database>,
  deps: PaymentWebhookDeps,
): Promise<Response> {
  const rawBody = await request.text();
  if (!rawBody.trim()) {
    return jsonResponse({ error: "Empty webhook payload" }, 400);
  }

  const signature =
    request.headers.get("x-payment-signature") ??
    request.headers.get("razorpay-signature") ??
    request.headers.get("stripe-signature") ??
    null;

  let verifiedGateway: PaymentGateway | null = null;
  let verifiedEvent: WebhookEvent | null = null;

  for (const slug of registeredGatewaySlugs()) {
    if (slug === "sandbox") continue;
    const gw = getGateway(slug);
    let credentials: Record<string, string>;
    try {
      credentials = await deps.resolveCredentials(supabase, slug);
    } catch {
      continue;
    }

    if (!credentials["webhook_secret"]) {
      continue;
    }

    try {
      const event = await gw.verifyWebhookSignature(rawBody, signature, credentials);
      if (event.signatureValid) {
        verifiedGateway = gw;
        verifiedEvent = event;
        break;
      }
    } catch {
      continue;
    }
  }

  if (!verifiedEvent || !verifiedGateway) {
    const isProduction = process.env["NODE_ENV"] === "production";
    const sandboxAllowed = !isProduction && process.env["PAYMENT_SANDBOX_WEBHOOK_ENABLED"] === "true";

    if (sandboxAllowed) {
      const sandboxSecret = process.env["PAYMENT_SANDBOX_WEBHOOK_SECRET"];
      if (sandboxSecret) {
        const expected = crypto.createHmac("sha256", sandboxSecret).update(rawBody).digest("hex");
        if (!signature || !constantTimeMatch(expected, signature)) {
          return jsonResponse({ error: "Invalid sandbox webhook signature" }, 401);
        }
      }
      verifiedGateway = defaultGateway();
      verifiedEvent = await verifiedGateway.verifyWebhookSignature(rawBody, signature, {});
    }
  }

  if (!verifiedEvent || !verifiedGateway || !verifiedEvent.signatureValid) {
    return jsonResponse({ error: "Invalid or missing payment webhook signature" }, 401);
  }

  const payload = (verifiedEvent.payload as Record<string, unknown>) ?? {};
  const dataObj = ((payload["data"] as Record<string, unknown> | undefined)?.["object"] ??
    undefined) as Record<string, unknown> | undefined;
  const dataMeta = (dataObj?.["metadata"] as Record<string, unknown> | undefined) ?? undefined;
  const paymentOrderId =
    (payload["payment_order_id"] as string) ??
    (payload["order_id"] as string) ??
    (payload["reference"] as string) ??
    (dataMeta?.["payment_order_id"] as string) ??
    (dataObj?.["payment_intent"] as string) ??
    null;

  if (!paymentOrderId) {
    return jsonResponse({ error: "Unable to resolve payment order from webhook" }, 400);
  }

  const idempotencyKey = `webhook:${verifiedEvent.gatewayEventId}`;
  const recorded = await deps.recordEvent(supabase, {
    payment_order_id: paymentOrderId,
    gateway: verifiedGateway.name,
    event_type: verifiedEvent.eventType,
    gateway_event_id: verifiedEvent.gatewayEventId,
    idempotency_key: idempotencyKey,
    payload,
    signature_valid: verifiedEvent.signatureValid,
    actor_id: "system",
  });

  if (!recorded.idempotent) {
    await deps.processEvent(supabase, recorded.id, "system");
  }

  return jsonResponse({ received: true, idempotent: recorded.idempotent }, 200);
}
