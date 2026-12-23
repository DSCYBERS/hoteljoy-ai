// Payment gateway adapters (production-ready) + sandbox (MOCKED).
// - Sandbox: no real money, for development only.
// - Razorpay / Stripe: real HTTP calls using decrypted credentials passed in.
// Credentials are never stored or returned in plaintext here; callers supply
// decrypted credentials fetched from payment_gateway_credentials.
// !!! WARNING !!! Sandbox mode does NOT process real money.

import { createHmac, timingSafeEqual } from "node:crypto";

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

export interface PaymentGateway {
  name: GatewayName;
  validate(credentials: Record<string, string>): Promise<{ ok: boolean; message: string }>;
  createOrder(
    input: PaymentOrderInput,
    credentials: Record<string, string>,
  ): Promise<PaymentOrderResult>;
  verifyWebhookSignature(
    rawBody: string,
    signature: string | null,
    credentials: Record<string, string>,
  ): Promise<WebhookEvent>;
  capture(
    orderId: string,
    credentials: Record<string, string>,
  ): Promise<{ status: string; amountPaise: number }>;
  refund(input: {
    orderId: string;
    amount: number;
    currency: string;
    idempotencyKey: string;
    reason?: string;
    credentials: Record<string, string>;
  }): Promise<RefundResult>;
  credentialHint(credentials: Record<string, string>): string;
}

/* ------------------------------------------------------------------ */
/* Helpers                                                            */
/* ------------------------------------------------------------------ */

function toPaise(amount: number): number {
  return Math.round(amount * 100);
}

function gatewayReference(prefix: string): string {
  return `${prefix}_${crypto.randomUUID().replace(/-/g, "").slice(0, 16)}`;
}

function requireCredential(credentials: Record<string, string>, key: string): string {
  const value = credentials[key];
  if (!value) throw new Error(`Missing gateway credential: ${key}`);
  return value;
}

function constantTimeCompare(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  return timingSafeEqual(Buffer.from(a), Buffer.from(b));
}

function hmacSha256(secret: string, data: string): string {
  return createHmac("sha256", secret).update(data).digest("hex");
}

/* ------------------------------------------------------------------ */
/* Sandbox (MOCKED) gateway                                           */
/* ------------------------------------------------------------------ */

export class SandboxGateway implements PaymentGateway {
  readonly name: GatewayName = "sandbox";

  async validate(): Promise<{ ok: boolean; message: string }> {
    return { ok: true, message: "Sandbox gateway reachable. No credentials required." };
  }

  async createOrder(input: PaymentOrderInput): Promise<PaymentOrderResult> {
    const amountPaise = toPaise(input.amount);
    const ref = gatewayReference("sandbox");
    return {
      orderId: crypto.randomUUID(),
      gatewayReference: ref,
      status: "authorized",
      amountPaise,
      currency: input.currency,
      clientSecret: `sandbox_secret_${ref}`,
    };
  }

  async verifyWebhookSignature(_rawBody: string, _signature: string | null): Promise<WebhookEvent> {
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
    return {
      refundId: crypto.randomUUID(),
      gatewayReference: gatewayReference("sandbox_refund"),
      status: "succeeded",
      amountPaise: toPaise(input.amount),
      currency: input.currency,
    };
  }

  credentialHint(): string {
    return "sandbox (mocked)";
  }
}

/* ------------------------------------------------------------------ */
/* Razorpay adapter                                                   */
/* ------------------------------------------------------------------ */

export class RazorpayGateway implements PaymentGateway {
  readonly name: GatewayName = "razorpay";
  private readonly base = "https://api.razorpay.com/v1";

  async validate(credentials: Record<string, string>): Promise<{ ok: boolean; message: string }> {
    const keyId = requireCredential(credentials, "key_id");
    const keySecret = requireCredential(credentials, "key_secret");
    try {
      const res = await fetch(`${this.base}/orders`, {
        method: "POST",
        headers: {
          Authorization: `Basic ${Buffer.from(`${keyId}:${keySecret}`).toString("base64")}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ amount: 100, currency: "INR", receipt: "validate" }),
      });
      if (res.status === 401 || res.status === 403) {
        return { ok: false, message: "Invalid Razorpay key_id / key_secret." };
      }
      if (!res.ok) return { ok: false, message: `Razorpay returned HTTP ${res.status}.` };
      return { ok: true, message: "Razorpay credentials accepted." };
    } catch (err) {
      return { ok: false, message: `Unable to reach Razorpay: ${(err as Error).message}` };
    }
  }

  async createOrder(
    input: PaymentOrderInput,
    credentials: Record<string, string>,
  ): Promise<PaymentOrderResult> {
    const keyId = requireCredential(credentials, "key_id");
    const keySecret = requireCredential(credentials, "key_secret");
    const amountPaise = toPaise(input.amount);
    const res = await fetch(`${this.base}/orders`, {
      method: "POST",
      headers: {
        Authorization: `Basic ${Buffer.from(`${keyId}:${keySecret}`).toString("base64")}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        amount: amountPaise,
        currency: input.currency.toUpperCase(),
        receipt: input.idempotencyKey,
        notes: input.metadata ?? {},
      }),
    });
    if (!res.ok) {
      const text = await res.text().catch(() => "");
      throw new Error(`Razorpay create order failed (HTTP ${res.status}): ${text}`);
    }
    const data = (await res.json()) as {
      id: string;
      status: string;
      amount: number;
      currency: string;
    };
    return {
      orderId: data.id,
      gatewayReference: data.id,
      status: data.status,
      amountPaise: data.amount,
      currency: data.currency,
      clientSecret: null,
    };
  }

  async verifyWebhookSignature(
    rawBody: string,
    signature: string | null,
    credentials: Record<string, string>,
  ): Promise<WebhookEvent> {
    const webhookSecret = requireCredential(credentials, "webhook_secret");
    if (!signature) throw new Error("Missing Razorpay webhook signature.");
    const expected = hmacSha256(webhookSecret, rawBody);
    if (!constantTimeCompare(expected, signature))
      throw new Error("Invalid Razorpay webhook signature.");
    let payload: Record<string, unknown> = {};
    try {
      payload = JSON.parse(rawBody) as Record<string, unknown>;
    } catch {
      /* non-JSON body, proceed with empty payload */
    }
    const entity = ((payload["payload"] as Record<string, unknown>) ?? {}) as Record<
      string,
      unknown
    >;
    const payment = ((entity["payment"] as Record<string, unknown>) ?? {}) as Record<
      string,
      unknown
    >;
    const gatewayEventId = String(payload["id"] ?? `razorpay_evt_${crypto.randomUUID()}`);
    const eventType = String(payload["event"] ?? "payment.captured");
    const paymentEntity = ((payment["entity"] as Record<string, unknown>) ?? {}) as Record<
      string,
      unknown
    >;
    const eventPayload: Record<string, unknown> = { ...payload };
    if (paymentEntity["order_id"]) {
      eventPayload.payment_order_id = String(paymentEntity["order_id"]);
    }
    return {
      gatewayEventId,
      eventType,
      payload: eventPayload,
      signatureValid: true,
    };
  }

  async capture(
    orderId: string,
    credentials: Record<string, string>,
  ): Promise<{ status: string; amountPaise: number }> {
    const keyId = requireCredential(credentials, "key_id");
    const keySecret = requireCredential(credentials, "key_secret");
    const res = await fetch(`${this.base}/payments/${orderId}/capture`, {
      method: "POST",
      headers: {
        Authorization: `Basic ${Buffer.from(`${keyId}:${keySecret}`).toString("base64")}`,
        "Content-Type": "application/json",
      },
    });
    if (!res.ok) {
      const text = await res.text().catch(() => "");
      throw new Error(`Razorpay capture failed (HTTP ${res.status}): ${text}`);
    }
    const data = (await res.json()) as { status: string; amount: number };
    return { status: data.status, amountPaise: data.amount };
  }

  async refund(input: {
    orderId: string;
    amount: number;
    currency: string;
    idempotencyKey: string;
    reason?: string;
    credentials: Record<string, string>;
  }): Promise<RefundResult> {
    const keyId = requireCredential(input.credentials, "key_id");
    const keySecret = requireCredential(input.credentials, "key_secret");
    const amountPaise = toPaise(input.amount);
    const res = await fetch(`${this.base}/payments/${input.orderId}/refund`, {
      method: "POST",
      headers: {
        Authorization: `Basic ${Buffer.from(`${keyId}:${keySecret}`).toString("base64")}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        amount: amountPaise,
        receipt: input.idempotencyKey,
        notes: input.reason ?? {},
      }),
    });
    if (!res.ok) {
      const text = await res.text().catch(() => "");
      throw new Error(`Razorpay refund failed (HTTP ${res.status}): ${text}`);
    }
    const data = (await res.json()) as { id: string; status: string; amount: number };
    return {
      refundId: data.id,
      gatewayReference: data.id,
      status: data.status,
      amountPaise: data.amount,
      currency: input.currency,
    };
  }

  credentialHint(credentials: Record<string, string>): string {
    const key = requireCredential(credentials, "key_id");
    return `rzr_test_••••${key.slice(-4)}`;
  }
}

/* ------------------------------------------------------------------ */
/* Stripe adapter                                                     */
/* ------------------------------------------------------------------ */

export class StripeGateway implements PaymentGateway {
  readonly name: GatewayName = "stripe";
  private readonly base = "https://api.stripe.com/v1";

  async validate(credentials: Record<string, string>): Promise<{ ok: boolean; message: string }> {
    const secretKey = requireCredential(credentials, "secret_key");
    try {
      const res = await fetch(`${this.base}/payment_intents`, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${secretKey}`,
          "Content-Type": "application/x-www-form-urlencoded",
        },
        body: "amount=100&currency=inr&automatic_payment_methods[enabled]=true",
      });
      if (res.status === 401 || res.status === 403) {
        return { ok: false, message: "Invalid Stripe secret key." };
      }
      if (!res.ok) return { ok: false, message: `Stripe returned HTTP ${res.status}.` };
      return { ok: true, message: "Stripe credentials accepted." };
    } catch (err) {
      return { ok: false, message: `Unable to reach Stripe: ${(err as Error).message}` };
    }
  }

  async createOrder(
    input: PaymentOrderInput,
    credentials: Record<string, string>,
  ): Promise<PaymentOrderResult> {
    const secretKey = requireCredential(credentials, "secret_key");
    const amountPaise = toPaise(input.amount);
    const body = new URLSearchParams();
    body.set("amount", String(amountPaise));
    body.set("currency", input.currency.toLowerCase());
    body.set("automatic_payment_methods[enabled]", "true");
    body.set("metadata[idempotency_key]", input.idempotencyKey);
    body.set("metadata[reservation_id]", input.reservationId);
    const res = await fetch(`${this.base}/payment_intents`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${secretKey}`,
        "Content-Type": "application/x-www-form-urlencoded",
      },
      body,
    });
    if (!res.ok) {
      const text = await res.text().catch(() => "");
      throw new Error(`Stripe create payment intent failed (HTTP ${res.status}): ${text}`);
    }
    const data = (await res.json()) as {
      id: string;
      status: string;
      amount: number;
      currency: string;
      client_secret: string | null;
    };
    return {
      orderId: data.id,
      gatewayReference: data.id,
      status: data.status,
      amountPaise: data.amount,
      currency: data.currency,
      clientSecret: data.client_secret,
    };
  }

  async verifyWebhookSignature(
    rawBody: string,
    signature: string | null,
    credentials: Record<string, string>,
  ): Promise<WebhookEvent> {
    const webhookSecret = requireCredential(credentials, "webhook_secret");
    if (!signature) throw new Error("Missing Stripe webhook signature.");
    const parts = signature
      .split(",")
      .map((p) => p.split("="))
      .filter((p) => p.length === 2) as [string, string][];
    const fields = Object.fromEntries(parts);
    const timestamp = fields["t"];
    const v1 = fields["v1"];
    if (!timestamp || !v1) throw new Error("Malformed Stripe signature header.");
    // Tolerance: 5 minutes clock skew (Stripe sends Unix seconds; accept ms if > 1e12).
    const parsedTs = Number(timestamp);
    const tsSeconds = parsedTs > 1e12 ? parsedTs / 1000 : parsedTs;
    if (!Number.isFinite(tsSeconds) || Math.abs(Date.now() / 1000 - tsSeconds) > 300)
      throw new Error("Stripe webhook timestamp outside tolerance.");
    const signedPayload = `${timestamp}.${rawBody}`;
    const expected = hmacSha256(webhookSecret, signedPayload);
    if (!constantTimeCompare(expected, v1)) throw new Error("Invalid Stripe webhook signature.");
    let payload: Record<string, unknown> = {};
    try {
      payload = JSON.parse(rawBody) as Record<string, unknown>;
    } catch {
      /* non-JSON body, proceed with empty payload */
    }
    const data = ((payload["data"] as Record<string, unknown>) ?? {}) as Record<string, unknown>;
    const object = ((data["object"] as Record<string, unknown>) ?? {}) as Record<string, unknown>;
    const eventPayload: Record<string, unknown> = { ...payload };
    const objectMeta = ((object["metadata"] as Record<string, unknown>) ?? {}) as Record<string, unknown>;
    const resolvedOrderId =
      objectMeta["payment_order_id"] ?? object["payment_intent"] ?? object["id"];
    if (resolvedOrderId) {
      eventPayload.payment_order_id = String(resolvedOrderId);
    }
    return {
      gatewayEventId: String(payload["id"] ?? `stripe_evt_${crypto.randomUUID()}`),
      eventType: String(payload["type"] ?? "payment_intent.succeeded"),
      payload: eventPayload,
      signatureValid: true,
    };
  }

  async capture(
    orderId: string,
    credentials: Record<string, string>,
  ): Promise<{ status: string; amountPaise: number }> {
    const secretKey = requireCredential(credentials, "secret_key");
    const res = await fetch(`${this.base}/payment_intents/${orderId}/capture`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${secretKey}`,
        "Content-Type": "application/x-www-form-urlencoded",
      },
    });
    if (!res.ok) {
      const text = await res.text().catch(() => "");
      throw new Error(`Stripe capture failed (HTTP ${res.status}): ${text}`);
    }
    const data = (await res.json()) as { status: string; amount: number };
    return { status: data.status, amountPaise: data.amount };
  }

  async refund(input: {
    orderId: string;
    amount: number;
    currency: string;
    idempotencyKey: string;
    reason?: string;
    credentials: Record<string, string>;
  }): Promise<RefundResult> {
    const secretKey = requireCredential(input.credentials, "secret_key");
    const amountPaise = toPaise(input.amount);
    const body = new URLSearchParams();
    body.set("payment_intent", input.orderId);
    body.set("amount", String(amountPaise));
    body.set("metadata[idempotency_key]", input.idempotencyKey);
    if (input.reason) body.set("metadata[reason]", input.reason);
    const res = await fetch(`${this.base}/refunds`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${secretKey}`,
        "Content-Type": "application/x-www-form-urlencoded",
      },
      body,
    });
    if (!res.ok) {
      const text = await res.text().catch(() => "");
      throw new Error(`Stripe refund failed (HTTP ${res.status}): ${text}`);
    }
    const data = (await res.json()) as {
      id: string;
      status: string;
      amount: number;
      currency: string;
    };
    return {
      refundId: data.id,
      gatewayReference: data.id,
      status: data.status,
      amountPaise: data.amount,
      currency: data.currency,
    };
  }

  credentialHint(credentials: Record<string, string>): string {
    const key = requireCredential(credentials, "secret_key");
    return `sk_test_••••${key.slice(-4)}`;
  }
}

/* ------------------------------------------------------------------ */
/* Gateway factory                                                    */
/* ------------------------------------------------------------------ */

const REGISTRY: Record<GatewayName, PaymentGateway> = {
  sandbox: new SandboxGateway(),
  razorpay: new RazorpayGateway(),
  stripe: new StripeGateway(),
};

export function getGateway(name: GatewayName): PaymentGateway {
  const gw = REGISTRY[name];
  if (!gw) throw new Error(`Unknown payment gateway: ${name}`);
  return gw;
}

export function defaultGateway(): PaymentGateway {
  const configured = (process.env["PAYMENT_GATEWAY"] ?? "sandbox") as GatewayName;
  return getGateway(configured);
}

export function registeredGatewaySlugs(): GatewayName[] {
  return Object.keys(REGISTRY) as GatewayName[];
}
