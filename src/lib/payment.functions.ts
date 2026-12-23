// Payment server functions: create payment orders, verify webhooks, list events,
// issue refunds. All monetary amounts are handled in integer paise.
// Uses the sandbox (MOCKED) gateway adapter by default.
// !!! WARNING !!! Sandbox mode does NOT process real money.

import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/integrations/supabase/types";
import { z } from "zod";
import { writeAudit } from "./audit.server";
import type { GatewayName, PaymentGateway, PaymentOrderInput } from "./payment.gateway.server";

type DB = SupabaseClient<Database>;

const CURRENCY_SCHEMA = z
  .string()
  .length(3)
  .regex(/^[A-Z]{3}$/);

/**
 * Resolve decrypted gateway credentials for the active gateway.
 * Environment defaults to PAYMENT_GATEWAY_ENV ("test" unless overridden).
 * Falls back to an empty record (sandbox) only when no credentials row exists;
 * decryption failures surface as errors so production never silently falls
 * back to sandbox.
 */
export async function resolveGatewayCredentials(
  db: DB,
  gateway: GatewayName,
): Promise<Record<string, string>> {
  const { decryptCredentials } = await import("./ota/crypto.server");
  const environment = (process.env["PAYMENT_GATEWAY_ENV"] ?? "test") as "test" | "live";
  const { data: row, error } = await db
    .from("payment_gateway_credentials")
    .select("credentials_ciphertext")
    .eq("gateway", gateway)
    .eq("environment", environment)
    .eq("is_active", true)
    .maybeSingle();
  if (error) throw error;
  if (!row?.credentials_ciphertext) return {};
  try {
    return decryptCredentials(row.credentials_ciphertext);
  } catch (err) {
    throw new Error(
      `Stored ${gateway} credentials could not be decrypted: ${(err as Error).message}`,
    );
  }
}

/* ------------------------------------------------------------------ */
/* Internal helpers (accept an explicit db client, usable by webhooks) */
/* ------------------------------------------------------------------ */

export async function recordPaymentEventInternal(
  db: DB,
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
) {
  // Idempotency: ignore duplicate webhook events.
  const { data: existing } = await db
    .from("payment_events")
    .select("id, processed")
    .eq("idempotency_key", data.idempotency_key)
    .maybeSingle();
  if (existing) {
    await writeAudit(
      db,
      data.actor_id,
      "payment.event.idempotent",
      "payment_event",
      (existing as any).id,
      {
        idempotency_key: data.idempotency_key,
        event_type: data.event_type,
        processed: (existing as any).processed,
      },
    );
    return { id: (existing as any).id, idempotent: true };
  }

  const { data: row, error } = await db
    .from("payment_events")
    .insert({
      payment_order_id: data.payment_order_id,
      gateway: data.gateway,
      event_type: data.event_type,
      gateway_event_id: data.gateway_event_id,
      idempotency_key: data.idempotency_key,
      payload: data.payload as never,
      signature_valid: data.signature_valid,
      processed: false,
    } as never)
    .select()
    .single();
  if (error) throw error;

  await writeAudit(db, data.actor_id, "payment.event.record", "payment_event", (row as any).id, {
    payment_order_id: data.payment_order_id,
    event_type: data.event_type,
    gateway_event_id: data.gateway_event_id,
    signature_valid: data.signature_valid,
  });
  return { id: (row as any).id, idempotent: false };
}

export async function processPaymentEventInternal(db: DB, eventId: string, actorId: string) {
  const { data: event, error } = await db
    .from("payment_events")
    .select("*, payment_orders(*)")
    .eq("id", eventId)
    .eq("processed", false)
    .maybeSingle();
  if (error) throw error;
  if (!event) throw new Error("Payment event not found or already processed.");

  const order = (event as any).payment_orders;
  if (!order) throw new Error("Payment event has no linked order.");

  let newStatus: string | null = null;
  switch ((event as any).event_type) {
    case "payment.captured":
    case "payment.authorized":
      newStatus = "captured";
      break;
    case "payment.failed":
      newStatus = "failed";
      break;
    case "payment.voided":
      newStatus = "voided";
      break;
    default:
      newStatus = order.status;
  }

  const updates: Record<string, unknown> = { processed: true };
  if (newStatus && newStatus !== order.status) updates.status = newStatus;

  const { data: updated, error: uerr } = await db
    .from("payment_orders")
    .update(updates as never)
    .eq("id", order.id)
    .select()
    .single();
  if (uerr) throw uerr;

  const { error: perr } = await db
    .from("payment_events")
    .update({ processed: true } as never)
    .eq("id", eventId);
  if (perr) throw perr;

  await writeAudit(db, actorId, "payment.event.process", "payment_order", order.id, {
    event_id: eventId,
    event_type: (event as any).event_type,
    previous_status: order.status,
    new_status: (updated as any).status,
  });
  return { payment_order: updated, status: (updated as any).status };
}

/* ------------------------------------------------------------------ */
/* TanStack server function wrappers                                  */
/* ------------------------------------------------------------------ */

export const createPaymentOrder = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .validator((d) =>
    z
      .object({
        reservation_id: z.string().uuid().optional(),
        guest_id: z.string().uuid(),
        amount: z.number().min(0.01).max(10_000_000),
        currency: CURRENCY_SCHEMA.default("INR"),
        idempotency_key: z.string().trim().min(1).max(128),
        metadata: z.record(z.string(), z.unknown()).optional().default({}),
      })
      .parse(d),
  )
  .handler(async ({ data, context }) => {
    const { supabase: db, userId } = context;
    const { defaultGateway } = await import("./payment.gateway.server");
    const gateway: PaymentGateway = defaultGateway();
    const credentials = await resolveGatewayCredentials(db, gateway.name as GatewayName);

    // Production gateways require configured credentials; fail closed.
    if (gateway.name !== "sandbox" && Object.keys(credentials).length === 0) {
      throw new Error(
        `No active ${gateway.name} credentials configured (PAYMENT_GATEWAY_ENV=${process.env["PAYMENT_GATEWAY_ENV"] ?? "test"}).`,
      );
    }

    // Idempotency: return existing order if this key was already used.
    const { data: existing } = await db
      .from("payment_orders")
      .select("*")
      .eq("idempotency_key", data.idempotency_key)
      .maybeSingle();
    if (existing) {
      await writeAudit(db, userId, "payment.order.idempotent", "payment_order", existing.id, {
        idempotency_key: data.idempotency_key,
        status: existing.status,
      });
      return existing;
    }

    const input: PaymentOrderInput = {
      reservationId: data.reservation_id ?? "",
      guestId: data.guest_id,
      amount: data.amount,
      currency: data.currency,
      idempotencyKey: data.idempotency_key,
      metadata: data.metadata,
    };

    const result = await gateway.createOrder(input, credentials);

    const { data: row, error } = await db
      .from("payment_orders")
      .insert({
        reservation_id: data.reservation_id ?? null,
        guest_id: data.guest_id,
        amount_paise: result.amountPaise,
        currency: result.currency,
        status: result.status,
        gateway: gateway.name,
        gateway_reference: result.gatewayReference ?? null,
        idempotency_key: data.idempotency_key,
        metadata: data.metadata as never,
      } as never)
      .select()
      .single();
    if (error) throw error;

    await writeAudit(db, userId, "payment.order.create", "payment_order", (row as any).id, {
      amount_paise: result.amountPaise,
      currency: result.currency,
      gateway: gateway.name,
      gateway_reference: result.gatewayReference,
      idempotency_key: data.idempotency_key,
    });
    return row;
  });

export const listPaymentOrders = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .validator((d) =>
    z
      .object({
        reservation_id: z.string().uuid().optional(),
        status: z.string().optional(),
        gateway: z.string().optional(),
        limit: z.number().int().min(1).max(100).default(50),
        offset: z.number().int().min(0).default(0),
      })
      .parse(d),
  )
  .handler(async ({ data, context }) => {
    const { supabase: db } = context;
    let q = db.from("payment_orders").select("*").order("created_at", { ascending: false });
    if (data.reservation_id) q = q.eq("reservation_id", data.reservation_id);
    if (data.status) q = q.eq("status", data.status);
    if (data.gateway) q = q.eq("gateway", data.gateway);
    q = q.range(data.offset, data.offset + data.limit - 1);
    const { data: rows, error } = await q;
    if (error) throw error;
    return rows ?? [];
  });

export const getPaymentOrder = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .validator((d) => z.object({ id: z.string().uuid() }).parse(d))
  .handler(async ({ data, context }) => {
    const { supabase: db } = context;
    const { data: row, error } = await db
      .from("payment_orders")
      .select("*")
      .eq("id", data.id)
      .maybeSingle();
    if (error) throw error;
    if (!row) throw new Error("Payment order not found.");
    return row;
  });

export const recordPaymentEvent = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .validator((d) =>
    z
      .object({
        payment_order_id: z.string().uuid(),
        gateway: z.string().trim().min(1),
        event_type: z.string().trim().min(1),
        gateway_event_id: z.string().trim().min(1),
        idempotency_key: z.string().trim().min(1).max(128),
        payload: z.record(z.string(), z.unknown()).default({}),
        signature_valid: z.boolean().default(false),
      })
      .parse(d),
  )
  .handler(async ({ data, context }) => {
    return recordPaymentEventInternal(context.supabase, {
      payment_order_id: data.payment_order_id,
      gateway: data.gateway,
      event_type: data.event_type,
      gateway_event_id: data.gateway_event_id,
      idempotency_key: data.idempotency_key,
      payload: data.payload,
      signature_valid: data.signature_valid,
      actor_id: context.userId,
    });
  });

export const processPaymentEvent = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .validator((d) => z.object({ event_id: z.string().uuid() }).parse(d))
  .handler(async ({ data, context }) => {
    return processPaymentEventInternal(context.supabase, data.event_id, context.userId);
  });

export const createRefund = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .validator((d) =>
    z
      .object({
        payment_order_id: z.string().uuid(),
        amount: z.number().min(0.01).max(10_000_000),
        currency: CURRENCY_SCHEMA.default("INR"),
        idempotency_key: z.string().trim().min(1).max(128),
        reason: z.string().trim().max(300).optional().or(z.literal("")),
      })
      .parse(d),
  )
  .handler(async ({ data, context }) => {
    const { supabase: db, userId } = context;
    const { defaultGateway } = await import("./payment.gateway.server");
    const gateway: PaymentGateway = defaultGateway();
    const credentials = await resolveGatewayCredentials(db, gateway.name as GatewayName);

    // Production gateways require configured credentials; fail closed.
    if (gateway.name !== "sandbox" && Object.keys(credentials).length === 0) {
      throw new Error(
        `No active ${gateway.name} credentials configured (PAYMENT_GATEWAY_ENV=${process.env["PAYMENT_GATEWAY_ENV"] ?? "test"}).`,
      );
    }

    const { data: order } = await db
      .from("payment_orders")
      .select("*")
      .eq("id", data.payment_order_id)
      .maybeSingle();
    if (!order) throw new Error("Payment order not found.");
    if ((order as any).status !== "captured" && (order as any).status !== "authorized")
      throw new Error("Only captured or authorized payments can be refunded.");

    // Idempotency: return existing refund if key already used.
    const { data: existing } = await db
      .from("refunds")
      .select("*")
      .eq("idempotency_key", data.idempotency_key)
      .maybeSingle();
    if (existing) {
      await writeAudit(db, userId, "payment.refund.idempotent", "refund", (existing as any).id, {
        idempotency_key: data.idempotency_key,
        status: (existing as any).status,
      });
      return existing;
    }

    const input = {
      orderId: data.payment_order_id,
      amount: data.amount,
      currency: data.currency,
      idempotencyKey: data.idempotency_key,
      reason: data.reason ?? undefined,
      credentials,
    };
    const result = await gateway.refund(input);

    const { data: row, error } = await db
      .from("refunds")
      .insert({
        payment_order_id: data.payment_order_id,
        amount_paise: result.amountPaise,
        currency: result.currency,
        status: result.status,
        gateway_reference: result.gatewayReference ?? null,
        idempotency_key: data.idempotency_key,
        reason: data.reason ?? undefined,
        metadata: {} as never,
      } as never)
      .select()
      .single();
    if (error) throw error;

    await writeAudit(db, userId, "payment.refund.create", "refund", (row as any).id, {
      payment_order_id: data.payment_order_id,
      amount_paise: result.amountPaise,
      currency: result.currency,
      gateway_reference: result.gatewayReference,
      idempotency_key: data.idempotency_key,
      reason: data.reason,
    });
    return row;
  });

export const listRefunds = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .validator((d) =>
    z
      .object({
        payment_order_id: z.string().uuid().optional(),
        status: z.string().optional(),
        limit: z.number().int().min(1).max(100).default(50),
        offset: z.number().int().min(0).default(0),
      })
      .parse(d),
  )
  .handler(async ({ data, context }) => {
    const { supabase: db } = context;
    let q = db.from("refunds").select("*").order("created_at", { ascending: false });
    if (data.payment_order_id) q = q.eq("payment_order_id", data.payment_order_id);
    if (data.status) q = q.eq("status", data.status);
    q = q.range(data.offset, data.offset + data.limit - 1);
    const { data: rows, error } = await q;
    if (error) throw error;
    return rows ?? [];
  });

export const listGatewayCredentials = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { supabase: db } = context;
    const { data: rows, error } = await db
      .from("payment_gateway_credentials")
      .select(
        "id, property_id, gateway, label, environment, credential_hint, is_active, created_at, updated_at",
      )
      .order("gateway")
      .order("environment");
    if (error) throw error;
    return rows ?? [];
  });

const credSchema = z.object({
  gateway: z.enum(["razorpay", "stripe"] as const),
  environment: z.enum(["test", "live"]).default("test"),
  label: z.string().trim().min(1).max(100).default("Gateway credentials"),
  credentials: z
    .record(z.string(), z.string())
    .refine((d) => Object.keys(d).length > 0, { message: "At least one credential is required" }),
  is_active: z.boolean().default(true),
});

export const upsertGatewayCredentials = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .validator((d) => credSchema.parse(d))
  .handler(async ({ data, context }) => {
    const { supabase: db, userId } = context;
    const { encryptCredentials, credentialHint } = await import("./ota/crypto.server");
    const ciphertext = encryptCredentials(data.credentials);
    const hint = credentialHint(data.credentials);

    // Deactivate any existing active credential for this gateway+environment.
    await db
      .from("payment_gateway_credentials")
      .update({ is_active: false } as never)
      .eq("gateway", data.gateway)
      .eq("environment", data.environment)
      .eq("is_active", true);

    const { data: row, error } = await db
      .from("payment_gateway_credentials")
      .insert({
        property_id: null,
        gateway: data.gateway,
        label: data.label,
        environment: data.environment,
        credentials_ciphertext: ciphertext,
        credential_hint: hint,
        is_active: data.is_active,
        created_by: userId,
      } as never)
      .select()
      .single();
    if (error) throw error;

    await writeAudit(
      db,
      userId,
      "payment.gateway.credentials.upsert",
      "payment_gateway_credentials",
      (row as any).id,
      {
        gateway: data.gateway,
        environment: data.environment,
        is_active: data.is_active,
      },
    );
    return row;
  });

export const validateGatewayCredentials = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .validator((d) =>
    z
      .object({
        gateway: z.enum(["razorpay", "stripe"] as const),
        environment: z.enum(["test", "live"]).default("test"),
      })
      .parse(d),
  )
  .handler(async ({ data, context }) => {
    const { supabase: db, userId } = context;
    const { data: row } = await db
      .from("payment_gateway_credentials")
      .select("credentials_ciphertext")
      .eq("gateway", data.gateway)
      .eq("environment", data.environment)
      .eq("is_active", true)
      .maybeSingle();
    if (!row?.credentials_ciphertext) {
      return { ok: false, message: "No active credentials configured for this gateway." };
    }
    let credentials: Record<string, string>;
    try {
      const { decryptCredentials } = await import("./ota/crypto.server");
      credentials = decryptCredentials(row.credentials_ciphertext);
    } catch {
      return { ok: false, message: "Stored credentials could not be decrypted." };
    }
    const { getGateway } = await import("./payment.gateway.server");
    const gateway: PaymentGateway = getGateway(data.gateway as GatewayName);
    const result = await gateway.validate(credentials);
    await writeAudit(
      db,
      userId,
      "payment.gateway.credentials.validate",
      "payment_gateway_credentials",
      null,
      {
        gateway: data.gateway,
        environment: data.environment,
        ok: result.ok,
      },
    );
    return result;
  });

export { type PaymentGateway };
