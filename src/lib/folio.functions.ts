import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { z } from "zod";
import { writeAudit } from "./audit.server";

export const PAYMENT_METHODS = [
  "cash",
  "card",
  "upi",
  "bank_transfer",
  "online",
  "corporate_credit",
] as const;
export const CHARGE_CATEGORIES = [
  "room",
  "restaurant",
  "laundry",
  "spa",
  "minibar",
  "banquet",
  "conference",
  "other",
] as const;

const nights = (a: string, b: string) =>
  Math.max(
    1,
    Math.round(
      (new Date(`${b}T00:00:00Z`).getTime() - new Date(`${a}T00:00:00Z`).getTime()) / 86400000,
    ),
  );

/** Full guest folio: stay, charge lines, payments, invoices and the live balance. */
export const getFolio = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) => z.object({ reservation_id: z.string().uuid() }).parse(d))
  .handler(async ({ data, context }) => {
    const db = context.supabase;
    const { data: reservation, error } = await db
      .from("reservations")
      .select(
        "*, guests(id, full_name, email, phone, company_id), rooms(number), room_types(name, base_price), companies(id, name, gstin, billing_address, address, state, state_code)",
      )
      .eq("id", data.reservation_id)
      .maybeSingle();
    if (error) throw error;
    if (!reservation) throw new Error("Reservation not found.");

    const [
      { data: charges },
      { data: payments },
      { data: invoices },
      { data: settings },
      { data: services },
    ] = await Promise.all([
      db
        .from("folio_charges")
        .select("*")
        .eq("reservation_id", data.reservation_id)
        .order("charge_date")
        .order("created_at"),
      db
        .from("payments")
        .select("*")
        .eq("reservation_id", data.reservation_id)
        .order("created_at", { ascending: false }),
      db
        .from("invoices")
        .select("id, invoice_number, total, status, issued_at")
        .eq("reservation_id", data.reservation_id)
        .order("issued_at", { ascending: false }),
      db.from("hotel_settings").select("*").eq("singleton", true).maybeSingle(),
      db
        .from("service_catalog")
        .select("id, name, category, sac_hsn, default_rate, default_price")
        .eq("active", true)
        .order("category")
        .order("name"),
    ]);

    const rows = charges ?? [];
    const taxable = rows.reduce((s: number, c: any) => s + Number(c.amount || 0), 0);
    const tax = rows.reduce(
      (s: number, c: any) => s + (Number(c.amount || 0) * Number(c.rate || 0)) / 100,
      0,
    );
    const chargesTotal = taxable + tax;
    const paid = (payments ?? [])
      .filter((p: any) => p.status === "completed")
      .reduce((s: number, p: any) => s + Number(p.amount || 0), 0);
    const pending = (payments ?? [])
      .filter((p: any) => p.status === "pending")
      .reduce((s: number, p: any) => s + Number(p.amount || 0), 0);

    const stayNights = nights((reservation as any).check_in, (reservation as any).check_out);
    const invoiced = rows.filter((c: any) => c.invoice_id);

    return {
      reservation,
      charges: rows,
      payments: payments ?? [],
      invoices: invoices ?? [],
      services: services ?? [],
      settings: settings ?? null,
      stayNights,
      totals: {
        taxable: Math.round(taxable * 100) / 100,
        tax: Math.round(tax * 100) / 100,
        chargesTotal: Math.round(chargesTotal * 100) / 100,
        paid,
        pending,
        balance: Math.round((chargesTotal - paid) * 100) / 100,
        reservationTotal: Number((reservation as any).total ?? 0),
        invoicedCount: invoiced.length,
      },
    };
  });

/** Post the room-nights charge for a stay from the reservation total (idempotent per stay). */
export const postRoomCharges = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) => z.object({ reservation_id: z.string().uuid() }).parse(d))
  .handler(async ({ data, context }) => {
    const { supabase: db, userId } = context;
    const { data: res } = await db
      .from("reservations")
      .select("id, guest_id, check_in, check_out, total, room_types(name)")
      .eq("id", data.reservation_id)
      .maybeSingle();
    if (!res) throw new Error("Reservation not found.");

    const { data: existing } = await db
      .from("folio_charges")
      .select("id")
      .eq("reservation_id", data.reservation_id)
      .eq("category", "room")
      .limit(1);
    if ((existing ?? []).length) return { created: 0, message: "Room charge already posted." };

    const { data: settings } = await db
      .from("hotel_settings")
      .select("sac_code")
      .eq("singleton", true)
      .maybeSingle();
    const n = nights((res as any).check_in, (res as any).check_out);
    const gross = Number((res as any).total ?? 0);
    // Reservation totals are quoted tax-inclusive on the website; strip 12% GST for the taxable base.
    const taxable = Math.round((gross / 1.12) * 100) / 100;
    const unit = Math.round((taxable / n) * 100) / 100;

    const { error } = await db.from("folio_charges").insert({
      reservation_id: data.reservation_id,
      guest_id: (res as any).guest_id,
      category: "room",
      description: `${(res as any).room_types?.name ?? "Room"} accommodation · ${n} night${n > 1 ? "s" : ""}`,
      hsn_sac: (settings as any)?.sac_code ?? "996311",
      quantity: n,
      unit_price: unit,
      rate: 12,
      amount: Math.round(unit * n * 100) / 100,
      charge_date: (res as any).check_in,
      posted_by: userId,
    } as never);
    if (error) throw error;
    await writeAudit(db, userId, "folio.room_charge", "reservation", data.reservation_id, {
      nights: n,
      taxable,
    });
    return { created: 1 };
  });

export const postFolioCharge = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) =>
    z
      .object({
        reservation_id: z.string().uuid(),
        service_id: z.string().uuid().nullable().optional(),
        category: z.enum(CHARGE_CATEGORIES).default("other"),
        description: z.string().trim().min(2).max(200),
        hsn_sac: z.string().trim().min(1).max(20).default("996311"),
        quantity: z.number().min(0.01).max(9999),
        unit_price: z.number().min(0).max(10_000_000),
        rate: z.number().min(0).max(50).default(12),
        charge_date: z
          .string()
          .regex(/^\d{4}-\d{2}-\d{2}$/)
          .optional(),
        notes: z.string().trim().max(300).optional().or(z.literal("")),
      })
      .parse(d),
  )
  .handler(async ({ data, context }) => {
    const { supabase: db, userId } = context;
    const { data: res } = await db
      .from("reservations")
      .select("id, guest_id")
      .eq("id", data.reservation_id)
      .maybeSingle();
    if (!res) throw new Error("Reservation not found.");
    const amount = Math.round(data.quantity * data.unit_price * 100) / 100;
    const { data: row, error } = await db
      .from("folio_charges")
      .insert({
        reservation_id: data.reservation_id,
        guest_id: (res as any).guest_id,
        service_id: data.service_id ?? null,
        category: data.category,
        description: data.description,
        hsn_sac: data.hsn_sac,
        quantity: data.quantity,
        unit_price: data.unit_price,
        rate: data.rate,
        amount,
        charge_date: data.charge_date ?? new Date().toISOString().slice(0, 10),
        notes: data.notes || null,
        posted_by: userId,
      } as never)
      .select("id")
      .single();
    if (error) throw error;
    await writeAudit(db, userId, "folio.charge.post", "reservation", data.reservation_id, {
      description: data.description,
      amount,
      category: data.category,
    });
    return { id: (row as any).id as string };
  });

export const deleteFolioCharge = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) => z.object({ id: z.string().uuid() }).parse(d))
  .handler(async ({ data, context }) => {
    const { supabase: db, userId } = context;
    const { data: row } = await db
      .from("folio_charges")
      .select("*")
      .eq("id", data.id)
      .maybeSingle();
    if (!row) throw new Error("Charge not found.");
    if ((row as any).invoice_id)
      throw new Error("This charge is already invoiced — cancel the invoice first.");
    const { error } = await db.from("folio_charges").delete().eq("id", data.id);
    if (error) throw new Error("Only a General Manager or above can remove a posted charge.");
    await writeAudit(
      db,
      userId,
      "folio.charge.delete",
      "reservation",
      (row as any).reservation_id,
      {
        description: (row as any).description,
        amount: Number((row as any).amount),
      },
    );
    return { ok: true };
  });

/** Collect money against a stay (cash / card / UPI / transfer / corporate credit). */
export const recordPayment = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) =>
    z
      .object({
        reservation_id: z.string().uuid(),
        method: z.enum(PAYMENT_METHODS),
        amount: z.number().min(1).max(100_000_000),
        tax: z.number().min(0).default(0),
        discount: z.number().min(0).default(0),
        reference: z.string().trim().max(120).optional().or(z.literal("")),
        card_last4: z
          .string()
          .trim()
          .regex(/^\d{4}$/)
          .optional()
          .or(z.literal("")),
        status: z.enum(["completed", "pending"]).default("completed"),
        notes: z.string().trim().max(300).optional().or(z.literal("")),
      })
      .parse(d),
  )
  .handler(async ({ data, context }) => {
    const { supabase: db, userId } = context;
    const { data: res } = await db
      .from("reservations")
      .select("id, guest_id")
      .eq("id", data.reservation_id)
      .maybeSingle();
    if (!res) throw new Error("Reservation not found.");

    const { data: row, error } = await db
      .from("payments")
      .insert({
        reservation_id: data.reservation_id,
        method: data.method,
        amount: data.amount,
        tax: data.tax,
        discount: data.discount,
        status: data.status,
        reference: data.reference || null,
        card_last4: data.card_last4 || null,
        notes: data.notes || null,
        received_by: userId,
      } as never)
      .select("id")
      .single();
    if (error) throw error;

    await writeAudit(db, userId, "payment.record", "reservation", data.reservation_id, {
      method: data.method,
      amount: data.amount,
      status: data.status,
      payment_id: (row as any).id,
    });
    return { id: (row as any).id as string };
  });

/** Settle or void a payment (e.g. mark an online prepayment as received). */
export const setPaymentStatus = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) =>
    z
      .object({
        id: z.string().uuid(),
        status: z.enum(["completed", "pending", "failed", "refunded"]),
      })
      .parse(d),
  )
  .handler(async ({ data, context }) => {
    const { supabase: db, userId } = context;
    const { data: row, error } = await db
      .from("payments")
      .update({ status: data.status } as never)
      .eq("id", data.id)
      .select("id, reservation_id, amount, method")
      .single();
    if (error) throw error;
    await writeAudit(
      db,
      userId,
      `payment.${data.status}`,
      "reservation",
      (row as any).reservation_id,
      {
        payment_id: data.id,
        amount: Number((row as any).amount),
        method: (row as any).method,
      },
    );
    return { ok: true };
  });

/** Mark folio charges as billed once an invoice exists, keeping the folio and invoice consistent. */
export const attachChargesToInvoice = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) =>
    z
      .object({
        invoice_id: z.string().uuid(),
        charge_ids: z.array(z.string().uuid()).min(1).max(200),
      })
      .parse(d),
  )
  .handler(async ({ data, context }) => {
    const { supabase: db, userId } = context;
    const { error } = await db
      .from("folio_charges")
      .update({ invoice_id: data.invoice_id } as never)
      .in("id", data.charge_ids);
    if (error) throw error;
    await writeAudit(db, userId, "folio.invoiced", "invoice", data.invoice_id, {
      charges: data.charge_ids.length,
    });
    return { ok: true };
  });
