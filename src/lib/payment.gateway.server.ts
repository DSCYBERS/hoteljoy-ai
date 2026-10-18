// Payment gateway adapter interface and sandbox (MOCKED) implementation.
// !!! WARNING !!! This is a MOCKED/sandbox gateway. It does NOT process real money.
// Do not connect this to a live gateway without replacing the adapter implementation
// and configuring real gateway credentials (GATEWAY_* env vars).
// This file is server-only.

import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/integrations/supabase/types";

type DB = SupabaseClient<Database>;

export type GatewayName = "sandbox" | "razorpay" | "stripe";

export type PaymentOrderInput = {
  reservationId: string;
  guestId: string;
  amount: number; // decimal major units (e.g. 1299.50 INR)
  currency: string;
  idempotencyKey: string;
  metadata?: Record<string, unknown>;
};

export type PaymentOrderResult = {
  orderId: string;
  gatewayReference: string | null;
  status: string;
  amountPaise: number;
  currency: string;
  clientSecret: string | null; // for client-side confirmation, if supported
};

export type WebhookEvent = {
  gatewayEventId: string;
  eventType: string;
  payload: Record<string, unknown>;
  signatureValid: boolean;
};

export type RefundResult = {
  refundId: string;
  gatewayReference: string | null;
  status: string;
  amountPaise: number;
  currency: string;
};

/** Shared gateway adapter contract. */
export interface PaymentGateway {
  name: GatewayName;
  createOrder(input: PaymentOrderInput): Promise<PaymentOrderResult>;
  verifyWebhook(rawBody: string, signature: string | null): Promise<WebhookEvent>;
  capture(orderId: string): Promise<{ status: string; amountPaise: number }>;
  refund(input: {
    orderId: string;
    amount: number; // decimal major units
    currency: string;
    idempotencyKey: string;
    reason?: string;
  }): Promise<RefundResult>;
}

/* ------------------------------------------------------------------ */
/* Sandbox (MOCKED) gateway                                           */
/* ------------------------------------------------------------------ */

function toPaise(amount: number): number {
  return Math.round(amount * 100);
}

function gatewayReference(prefix: string): string {
  return `${prefix}_${crypto.randomUUID().replace(/-/g, "").slice(0, 16)}`;
}

export class SandboxGateway implements PaymentGateway {
  readonly name: GatewayName = "sandbox";

  async createOrder(input: PaymentOrderInput): Promise<PaymentOrderResult> {
    // Simulated sandbox response — no real money moves.
    const amountPaise = toPaise(input.amount);
    const ref = gatewayReference("sandbox");
    return {
      orderId: crypto.randomUUID(),
      gatewayReference: ref,
      status: "authorized", // sandbox pre-authorizes immediately
      amountPaise,
      currency: input.currency,
      clientSecret: `sandbox_secret_${ref}`,
    };
  }

  async verifyWebhook(_rawBody: string, _signature: string | null): Promise<WebhookEvent> {
    // Sandbox webhooks carry no verifiable signature; accept and mark valid for testing.
    return {
      gatewayEventId: `sandbox_evt_${crypto.randomUUID()}`,
      eventType: "payment.captured",
      payload: {},
      signatureValid: true,
    };
  }

  async capture(orderId: string): Promise<{ status: string; amountPaise: number }> {
    return { status: "captured", amountPaise: 0 };
  }

  async refund(input: {
    orderId: string;
    amount: number;
    currency: string;
    idempotencyKey: string;
    reason?: string;
  }): Promise<RefundResult> {
    const amountPaise = toPaise(input.amount);
    return {
      refundId: crypto.randomUUID(),
      gatewayReference: gatewayReference("sandbox_refund"),
      status: "succeeded",
      amountPaise,
      currency: input.currency,
    };
  }
}

/* ------------------------------------------------------------------ */
/* Gateway factory                                                    */
/* ------------------------------------------------------------------ */

export function getGateway(name: GatewayName): PaymentGateway {
  switch (name) {
    case "sandbox":
      return new SandboxGateway();
    case "razorpay":
    case "stripe":
      throw new Error(`${name} gateway adapter is not implemented. Use 'sandbox' for development.`);
    default:
      throw new Error(`Unknown payment gateway: ${name}`);
  }
}

/** Default gateway used when none is configured. Always sandbox. */
export function defaultGateway(): PaymentGateway {
  const configured = (process.env["PAYMENT_GATEWAY"] ?? "sandbox") as GatewayName;
  return getGateway(configured);
}

/** Store encrypted gateway credentials per connection (server-only). */
export async function storeGatewayCredentials(
  _db: DB,
  _gateway: GatewayName,
  _credentials: Record<string, unknown>,
): Promise<void> {
  throw new Error("Gateway credential storage is not wired up for sandbox mode.");
}
