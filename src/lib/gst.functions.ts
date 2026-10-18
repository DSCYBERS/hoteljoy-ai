import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { z } from "zod";
import { writeAudit } from "./audit.server";

// ---------- Settings ----------
export const getHotelSettings = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { data, error } = await context.supabase
      .from("hotel_settings")
      .select("*")
      .eq("singleton", true)
      .maybeSingle();
    if (error) throw error;
    return data;
  });

export const updateHotelSettings = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) =>
    z
      .object({
        legal_name: z.string().trim().min(1).max(200),
        gstin: z.string().trim().max(20).optional().nullable(),
        pan: z.string().trim().max(20).optional().nullable(),
        address: z.string().trim().max(500),
        state: z.string().trim().min(1).max(80),
        state_code: z.string().trim().min(1).max(3),
        city: z.string().trim().max(120).optional().nullable(),
        pincode: z.string().trim().max(10).optional().nullable(),
        phone: z.string().trim().max(40).optional().nullable(),
        email: z.string().trim().email().max(200).optional().nullable().or(z.literal("")),
        sac_code: z.string().trim().max(20).default("996311"),
        invoice_prefix: z.string().trim().min(1).max(20).default("INV"),
        terms: z.string().max(2000).optional().nullable(),
        upi_id: z.string().trim().max(120).optional().nullable(),
      })
      .parse(d),
  )
  .handler(async ({ data, context }) => {
    const { supabase, userId } = context;
    const { data: row, error } = await supabase
      .from("hotel_settings")
      .update(data as never)
      .eq("singleton", true)
      .select()
      .single();
    if (error) throw error;
    await writeAudit(supabase, userId, "settings.update", "hotel_settings", row.id, {});
    return row;
  });

// ---------- Service catalog ----------
export const listServices = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { data, error } = await context.supabase
      .from("service_catalog")
      .select("*")
      .order("category")
      .order("name");
    if (error) throw error;
    return data ?? [];
  });

export const upsertService = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) =>
    z
      .object({
        id: z.string().uuid().optional(),
        name: z.string().trim().min(1).max(120),
        category: z.enum([
          "room",
          "restaurant",
          "laundry",
          "spa",
          "banquet",
          "conference",
          "minibar",
          "other",
        ]),
        sac_hsn: z.string().trim().min(1).max(20),
        default_rate: z.number().min(0).max(50),
        default_price: z.number().min(0).default(0),
        active: z.boolean().default(true),
      })
      .parse(d),
  )
  .handler(async ({ data, context }) => {
    const { supabase, userId } = context;
    let out;
    if (data.id) {
      const { data: r, error } = await supabase
        .from("service_catalog")
        .update(data as never)
        .eq("id", data.id)
        .select()
        .single();
      if (error) throw error;
      out = r;
    } else {
      const { id: _, ...ins } = data;
      const { data: r, error } = await supabase
        .from("service_catalog")
        .insert(ins as never)
        .select()
        .single();
      if (error) throw error;
      out = r;
    }
    await writeAudit(
      supabase,
      userId,
      data.id ? "service.update" : "service.create",
      "service_catalog",
      out.id,
      { name: out.name },
    );
    return out;
  });

// ---------- Invoices ----------
const lineInput = z.object({
  service_id: z.string().uuid().nullable().optional(),
  description: z.string().trim().min(1).max(200),
  hsn_sac: z.string().trim().min(1).max(20),
  quantity: z.number().min(0.01),
  unit_price: z.number().min(0),
  discount: z.number().min(0).default(0),
  rate: z.number().min(0).max(50),
});

function fyFor(date: Date): string {
  const y = date.getFullYear();
  const m = date.getMonth() + 1;
  // Indian FY: Apr–Mar
  const start = m >= 4 ? y : y - 1;
  const end = (start + 1) % 100;
  return `${start}-${String(end).padStart(2, "0")}`;
}

export const createInvoice = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) =>
    z
      .object({
        reservation_id: z.string().uuid().nullable().optional(),
        guest_id: z.string().uuid().nullable().optional(),
        company_id: z.string().uuid().nullable().optional(),
        bill_to_type: z.enum(["guest", "company"]).default("guest"),
        bill_to_name: z.string().trim().min(1).max(200),
        bill_to_gstin: z.string().trim().max(20).optional().nullable(),
        bill_to_address: z.string().trim().max(500).optional().nullable(),
        place_of_supply: z.string().trim().min(1).max(80),
        place_of_supply_code: z.string().trim().min(1).max(3),
        service_charge: z.number().min(0).default(0),
        discount: z.number().min(0).default(0),
        notes: z.string().max(1000).optional().nullable(),
        po_number: z.string().trim().max(120).optional().nullable(),
        cost_center: z.string().trim().max(120).optional().nullable(),
        department: z.string().trim().max(120).optional().nullable(),
        employee_id: z.string().trim().max(60).optional().nullable(),
        employee_name: z.string().trim().max(200).optional().nullable(),
        override_credit_limit: z.boolean().default(false),
        lines: z.array(lineInput).min(1),
      })
      .parse(d),
  )
  .handler(async ({ data, context }) => {
    const { supabase, userId } = context;
    const { data: settings } = await supabase
      .from("hotel_settings")
      .select("*")
      .eq("singleton", true)
      .single();
    if (!settings) throw new Error("Configure hotel settings first.");

    const isInter = (data.place_of_supply_code ?? "") !== (settings.state_code ?? "");
    let subtotal = 0,
      taxable = 0,
      cgstT = 0,
      sgstT = 0,
      igstT = 0;
    const computed = data.lines.map((l) => {
      const gross = l.quantity * l.unit_price;
      const line_taxable = Math.max(0, gross - l.discount);
      const taxAmt = (line_taxable * l.rate) / 100;
      const cgst = isInter ? 0 : taxAmt / 2;
      const sgst = isInter ? 0 : taxAmt / 2;
      const igst = isInter ? taxAmt : 0;
      const total = line_taxable + taxAmt;
      subtotal += gross;
      taxable += line_taxable;
      cgstT += cgst;
      sgstT += sgst;
      igstT += igst;
      return { ...l, taxable: line_taxable, cgst, sgst, igst, total };
    });
    const grandTotal = taxable + cgstT + sgstT + igstT + data.service_charge - data.discount;

    // Credit-limit check for corporate invoices
    let creditWarning: { level: "warn" | "block"; message: string; utilization: number } | null =
      null;
    if (data.bill_to_type === "company" && data.company_id) {
      const { data: co } = await supabase
        .from("companies")
        .select("id,name,credit_limit,payment_terms_days")
        .eq("id", data.company_id)
        .single();
      const limit = Number(co?.credit_limit ?? 0);
      if (limit > 0) {
        const { data: openInvs } = await supabase
          .from("invoices")
          .select("total,status")
          .eq("company_id", data.company_id);
        const outstanding = (openInvs ?? [])
          .filter((i: any) => i.status !== "void" && i.status !== "paid")
          .reduce((s: number, i: any) => s + Number(i.total ?? 0), 0);
        const projected = outstanding + grandTotal;
        const util = (projected / limit) * 100;
        if (projected > limit && !data.override_credit_limit) {
          throw new Error(
            `Credit limit exceeded for ${co?.name}. Outstanding ₹${outstanding.toFixed(2)} + this invoice ₹${grandTotal.toFixed(2)} > limit ₹${limit.toFixed(2)}. Enable override to proceed.`,
          );
        }
        if (util >= 80) {
          creditWarning = {
            level: projected > limit ? "block" : "warn",
            message: `${co?.name} is at ${util.toFixed(0)}% of its ₹${limit.toLocaleString("en-IN")} credit limit.`,
            utilization: util,
          };
        }
      }
    }

    const now = new Date();
    const fy = fyFor(now);
    // Authorize the caller with their own (RLS-bound) session before using the
    // trusted server client for gap-free sequence allocation.
    const { data: canBill } = await supabase.rpc("has_min_role", {
      _user_id: userId,
      _min: "receptionist",
    });
    if (!canBill) throw new Error("You do not have permission to issue invoices.");
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data: numRow, error: numErr } = await supabaseAdmin.rpc("next_invoice_number", {
      _fy: fy,
      _prefix: settings.invoice_prefix,
    });
    if (numErr) throw numErr;
    const invoice_number = numRow as string;

    const qr_payload = settings.upi_id
      ? `upi://pay?pa=${encodeURIComponent(settings.upi_id)}&pn=${encodeURIComponent(settings.legal_name)}&am=${grandTotal.toFixed(2)}&tn=${encodeURIComponent(invoice_number)}&cu=INR`
      : null;

    // due_date from company payment terms
    let due_date: string | null = null;
    if (data.bill_to_type === "company" && data.company_id) {
      const { data: co } = await supabase
        .from("companies")
        .select("payment_terms_days")
        .eq("id", data.company_id)
        .single();
      const days = Number(co?.payment_terms_days ?? 30);
      const d = new Date(now);
      d.setDate(d.getDate() + days);
      due_date = d.toISOString().slice(0, 10);
    }

    const { data: inv, error: invErr } = await supabase
      .from("invoices")
      .insert({
        reservation_id: data.reservation_id ?? null,
        guest_id: data.guest_id ?? null,
        company_id: data.company_id ?? null,
        invoice_number,
        gst_number: data.bill_to_gstin ?? null,
        subtotal,
        tax: cgstT + sgstT + igstT,
        discount: data.discount,
        total: grandTotal,
        currency: "INR",
        financial_year: fy,
        place_of_supply: data.place_of_supply,
        place_of_supply_code: data.place_of_supply_code,
        is_interstate: isInter,
        taxable_amount: taxable,
        cgst: cgstT,
        sgst: sgstT,
        igst: igstT,
        service_charge: data.service_charge,
        qr_payload,
        bill_to_type: data.bill_to_type,
        bill_to_name: data.bill_to_name,
        bill_to_gstin: data.bill_to_gstin ?? null,
        bill_to_address: data.bill_to_address ?? null,
        po_number: data.po_number ?? null,
        cost_center: data.cost_center ?? null,
        department: data.department ?? null,
        employee_id: data.employee_id ?? null,
        employee_name: data.employee_name ?? null,
        due_date,
        status: "issued",
        version: 1,
        notes: data.notes ?? null,
      } as never)
      .select()
      .single();
    if (invErr) throw invErr;

    const linesPayload = computed.map((c) => ({
      invoice_id: inv.id,
      service_id: c.service_id ?? null,
      description: c.description,
      hsn_sac: c.hsn_sac,
      quantity: c.quantity,
      unit_price: c.unit_price,
      discount: c.discount,
      taxable: c.taxable,
      rate: c.rate,
      cgst: c.cgst,
      sgst: c.sgst,
      igst: c.igst,
      total: c.total,
    }));
    const { error: linesErr } = await supabase.from("invoice_lines").insert(linesPayload as never);
    if (linesErr) throw linesErr;

    await supabase.from("invoice_versions").insert({
      invoice_id: inv.id,
      version: 1,
      snapshot: { invoice: inv, lines: linesPayload } as never,
      action: "create",
      actor_id: userId,
    } as never);
    await writeAudit(supabase, userId, "invoice.create", "invoice", inv.id, {
      number: invoice_number,
      total: grandTotal,
      company_id: data.company_id ?? null,
    });

    // Broadcast credit-limit notification to caller
    if (creditWarning) {
      await supabase.from("notifications").insert({
        user_id: userId,
        type: "credit.warning",
        title:
          creditWarning.level === "block" ? "Credit limit exceeded" : "Approaching credit limit",
        body: creditWarning.message,
        entity_type: "company",
        entity_id: data.company_id,
      } as never);
    }

    return { ...inv, _credit_warning: creditWarning };
  });

// Log invoice PDF export for compliance audit trail
export const logInvoiceExport = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) =>
    z.object({ id: z.string().uuid(), format: z.enum(["pdf", "csv"]).default("pdf") }).parse(d),
  )
  .handler(async ({ data, context }) => {
    await writeAudit(context.supabase, context.userId, "invoice.export", "invoice", data.id, {
      format: data.format,
    });
    return { ok: true };
  });

export const listInvoices = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) =>
    z
      .object({
        q: z.string().optional(),
        status: z.string().optional(),
        from: z.string().optional(),
        to: z.string().optional(),
        limit: z.number().int().min(1).max(500).default(200),
      })
      .parse(d ?? {}),
  )
  .handler(async ({ data, context }) => {
    let q = context.supabase
      .from("invoices")
      .select("*, guests(full_name)")
      .order("issued_at", { ascending: false })
      .limit(data.limit);
    if (data.status) q = q.eq("status", data.status);
    if (data.from) q = q.gte("issued_at", data.from);
    if (data.to) q = q.lte("issued_at", data.to);
    if (data.q)
      q = q.or(
        `invoice_number.ilike.%${data.q}%,bill_to_name.ilike.%${data.q}%,bill_to_gstin.ilike.%${data.q}%`,
      );
    const { data: rows, error } = await q;
    if (error) throw error;
    return rows ?? [];
  });

export const getInvoice = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) => z.object({ id: z.string().uuid() }).parse(d))
  .handler(async ({ data, context }) => {
    const [{ data: inv, error: e1 }, { data: lines, error: e2 }, { data: settings }] =
      await Promise.all([
        context.supabase
          .from("invoices")
          .select("*, guests(full_name, email, phone)")
          .eq("id", data.id)
          .single(),
        context.supabase
          .from("invoice_lines")
          .select("*")
          .eq("invoice_id", data.id)
          .order("created_at"),
        context.supabase.from("hotel_settings").select("*").eq("singleton", true).single(),
      ]);
    if (e1) throw e1;
    if (e2) throw e2;
    return { invoice: inv, lines: lines ?? [], settings };
  });

export const voidInvoice = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) =>
    z.object({ id: z.string().uuid(), reason: z.string().max(500).optional() }).parse(d),
  )
  .handler(async ({ data, context }) => {
    const { supabase, userId } = context;
    const ok = await supabase.rpc("has_min_role", { _user_id: userId, _min: "hotel_owner" });
    if (!ok.data) throw new Error("Only Hotel Owners or Super Admins may void invoices.");
    const { data: existing, error: e1 } = await supabase
      .from("invoices")
      .select("*")
      .eq("id", data.id)
      .single();
    if (e1) throw e1;
    const { data: r, error } = await supabase
      .from("invoices")
      .update({
        status: "void",
        version: (existing.version ?? 1) + 1,
        notes: data.reason ?? existing.notes,
      } as never)
      .eq("id", data.id)
      .select()
      .single();
    if (error) throw error;
    await supabase.from("invoice_versions").insert({
      invoice_id: data.id,
      version: r.version,
      snapshot: { invoice: r } as never,
      action: "void",
      actor_id: userId,
    } as never);
    await writeAudit(supabase, userId, "invoice.void", "invoice", data.id, {
      reason: data.reason ?? null,
    });
    return r;
  });
