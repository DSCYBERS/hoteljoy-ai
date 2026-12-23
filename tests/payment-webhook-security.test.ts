import crypto from "node:crypto";
import { afterEach, describe, expect, it, vi } from "vitest";
import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "../src/integrations/supabase/types";
import { handlePaymentWebhook } from "../src/lib/payment.webhook.server";

const FAKE_SUPABASE = {} as SupabaseClient<Database>;

describe("Payment Webhook Security (P0 fail-closed verification)", () => {
  const originalEnv = { ...process.env };

  afterEach(() => {
    process.env = { ...originalEnv };
    vi.restoreAllMocks();
  });

  it("rejects unsigned webhook payload with 401 when no gateway verifies signature", async () => {
    process.env["NODE_ENV"] = "production";
    delete process.env["PAYMENT_SANDBOX_WEBHOOK_ENABLED"];

    const recordEvent = vi.fn();
    const processEvent = vi.fn();
    const req = new Request("https://example.com/api/payments/webhook", {
      method: "POST",
      body: JSON.stringify({ payment_order_id: "ord_victim", event: "payment.captured" }),
    });

    const res = await handlePaymentWebhook(req, FAKE_SUPABASE, {
      resolveCredentials: async () => ({}),
      recordEvent,
      processEvent,
    });

    expect(res.status).toBe(401);
    expect(recordEvent).not.toHaveBeenCalled();
    expect(processEvent).not.toHaveBeenCalled();
  });

  it("rejects forged Razorpay signature with 401 even when secret exists", async () => {
    process.env["NODE_ENV"] = "production";

    const recordEvent = vi.fn();
    const req = new Request("https://example.com/api/payments/webhook", {
      method: "POST",
      headers: { "razorpay-signature": "forged_hex_signature" },
      body: JSON.stringify({ id: "evt_1", payment_order_id: "ord_123", event: "payment.captured" }),
    });

    const res = await handlePaymentWebhook(req, FAKE_SUPABASE, {
      resolveCredentials: async (_sb, slug) =>
        slug === "razorpay" ? { webhook_secret: "rzp_live_secret_123" } : {},
      recordEvent,
      processEvent: vi.fn(),
    });

    expect(res.status).toBe(401);
    expect(recordEvent).not.toHaveBeenCalled();
  });

  it("ignores PAYMENT_SANDBOX_WEBHOOK_ENABLED in production and still returns 401", async () => {
    process.env["NODE_ENV"] = "production";
    process.env["PAYMENT_SANDBOX_WEBHOOK_ENABLED"] = "true";

    const recordEvent = vi.fn();
    const req = new Request("https://example.com/api/payments/webhook", {
      method: "POST",
      body: JSON.stringify({ payment_order_id: "ord_victim", event: "payment.captured" }),
    });

    const res = await handlePaymentWebhook(req, FAKE_SUPABASE, {
      resolveCredentials: async () => ({}),
      recordEvent,
      processEvent: vi.fn(),
    });

    expect(res.status).toBe(401);
    expect(recordEvent).not.toHaveBeenCalled();
  });

  it("accepts valid Stripe webhook signature using Unix seconds timestamp", async () => {
    process.env["NODE_ENV"] = "production";
    const secret = "whsec_test_stripe_secret";
    const rawBody = JSON.stringify({
      id: "evt_stripe_valid_1",
      type: "payment_intent.succeeded",
      data: { object: { metadata: { payment_order_id: "ord_stripe_99" } } },
    });
    const tsSeconds = Math.floor(Date.now() / 1000);
    const sig = crypto
      .createHmac("sha256", secret)
      .update(`${tsSeconds}.${rawBody}`)
      .digest("hex");

    const recordEvent = vi.fn().mockResolvedValue({ id: "pe_1", idempotent: false });
    const processEvent = vi.fn().mockResolvedValue({});

    const req = new Request("https://example.com/api/payments/webhook", {
      method: "POST",
      headers: { "stripe-signature": `t=${tsSeconds},v1=${sig}` },
      body: rawBody,
    });

    const res = await handlePaymentWebhook(req, FAKE_SUPABASE, {
      resolveCredentials: async (_sb, slug) =>
        slug === "stripe" ? { webhook_secret: secret } : {},
      recordEvent,
      processEvent,
    });

    expect(res.status).toBe(200);
    expect(recordEvent).toHaveBeenCalledOnce();
    expect(processEvent).toHaveBeenCalledWith(FAKE_SUPABASE, "pe_1", "system");
  });

  it("accepts valid Razorpay HMAC signature and preserves idempotency", async () => {
    process.env["NODE_ENV"] = "production";
    const secret = "rzp_webhook_secret_abc";
    const rawBody = JSON.stringify({
      id: "evt_rzp_1",
      event: "payment.captured",
      payment_order_id: "ord_rzp_42",
    });
    const sig = crypto.createHmac("sha256", secret).update(rawBody).digest("hex");

    const recordEvent = vi.fn().mockResolvedValue({ id: "pe_dup", idempotent: true });
    const processEvent = vi.fn();

    const req = new Request("https://example.com/api/payments/webhook", {
      method: "POST",
      headers: { "razorpay-signature": sig },
      body: rawBody,
    });

    const res = await handlePaymentWebhook(req, FAKE_SUPABASE, {
      resolveCredentials: async (_sb, slug) =>
        slug === "razorpay" ? { webhook_secret: secret } : {},
      recordEvent,
      processEvent,
    });

    expect(res.status).toBe(200);
    const json = (await res.json()) as { received: boolean; idempotent: boolean };
    expect(json).toEqual({ received: true, idempotent: true });
    expect(processEvent).not.toHaveBeenCalled();
  });
});
