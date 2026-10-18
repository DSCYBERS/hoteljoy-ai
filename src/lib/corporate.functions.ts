import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { z } from "zod";
import { writeAudit } from "./audit.server";

// ---------- Companies ----------
export const listCompanies = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) =>
    z.object({ q: z.string().optional(), active: z.boolean().optional() }).parse(d ?? {}),
  )
  .handler(async ({ data, context }) => {
    let q = context.supabase.from("companies").select("*").order("name");
    if (data.active !== undefined) q = q.eq("active", data.active);
    if (data.q) q = q.or(`name.ilike.%${data.q}%,gstin.ilike.%${data.q}%,email.ilike.%${data.q}%`);
    const { data: rows, error } = await q;
    if (error) throw error;
    return rows ?? [];
  });

const companyInput = z.object({
  id: z.string().uuid().optional(),
  name: z.string().trim().min(1).max(200),
  gstin: z.string().trim().max(20).optional().nullable(),
  pan: z.string().trim().max(20).optional().nullable(),
  address: z.string().trim().max(500).optional().nullable(),
  billing_address: z.string().trim().max(500).optional().nullable(),
  city: z.string().trim().max(120).optional().nullable(),
  state: z.string().trim().max(80).optional().nullable(),
  state_code: z.string().trim().max(3).optional().nullable(),
  pincode: z.string().trim().max(10).optional().nullable(),
  contact_name: z.string().trim().max(120).optional().nullable(),
  email: z.string().trim().email().max(200).optional().nullable().or(z.literal("")),
  phone: z.string().trim().max(40).optional().nullable(),
  payment_terms_days: z.number().int().min(0).max(365).default(30),
  credit_limit: z.number().min(0).default(0),
  notes: z.string().max(2000).optional().nullable(),
  active: z.boolean().default(true),
});

export const upsertCompany = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) => companyInput.parse(d))
  .handler(async ({ data, context }) => {
    const { supabase, userId } = context;
    let row;
    if (data.id) {
      const { id, ...upd } = data;
      const { data: r, error } = await supabase
        .from("companies")
        .update(upd as never)
        .eq("id", id)
        .select()
        .single();
      if (error) throw error;
      row = r;
    } else {
      const { id: _drop, ...ins } = data;
      const { data: r, error } = await supabase
        .from("companies")
        .insert({ ...ins, created_by: userId } as never)
        .select()
        .single();
      if (error) throw error;
      row = r;
    }
    await writeAudit(
      supabase,
      userId,
      data.id ? "company.update" : "company.create",
      "company",
      row.id,
      { name: row.name },
    );
    return row;
  });

export const getCompany = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) => z.object({ id: z.string().uuid() }).parse(d))
  .handler(async ({ data, context }) => {
    const { supabase } = context;
    const [c, contacts, invoices, statements] = await Promise.all([
      supabase.from("companies").select("*").eq("id", data.id).single(),
      supabase.from("company_contacts").select("*").eq("company_id", data.id).order("full_name"),
      supabase
        .from("invoices")
        .select("*")
        .eq("company_id", data.id)
        .order("issued_at", { ascending: false })
        .limit(200),
      supabase
        .from("corporate_statements")
        .select("*")
        .eq("company_id", data.id)
        .order("period_start", { ascending: false }),
    ]);
    if (c.error) throw c.error;
    const outstanding = (invoices.data ?? [])
      .filter((i: any) => i.status !== "void" && i.status !== "paid")
      .reduce((s: number, i: any) => s + Number(i.total ?? 0), 0);
    const totalBilled = (invoices.data ?? [])
      .filter((i: any) => i.status !== "void")
      .reduce((s: number, i: any) => s + Number(i.total ?? 0), 0);
    return {
      company: c.data,
      contacts: contacts.data ?? [],
      invoices: invoices.data ?? [],
      statements: statements.data ?? [],
      outstanding,
      total_billed: totalBilled,
      credit_available: Math.max(0, Number(c.data.credit_limit ?? 0) - outstanding),
    };
  });

// ---------- Contacts ----------
export const upsertContact = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) =>
    z
      .object({
        id: z.string().uuid().optional(),
        company_id: z.string().uuid(),
        employee_id: z.string().trim().max(60).optional().nullable(),
        full_name: z.string().trim().min(1).max(200),
        email: z.string().trim().email().max(200).optional().nullable().or(z.literal("")),
        phone: z.string().trim().max(40).optional().nullable(),
        department: z.string().trim().max(120).optional().nullable(),
        cost_center: z.string().trim().max(120).optional().nullable(),
        designation: z.string().trim().max(120).optional().nullable(),
        active: z.boolean().default(true),
      })
      .parse(d),
  )
  .handler(async ({ data, context }) => {
    const { supabase, userId } = context;
    let out;
    if (data.id) {
      const { id, ...upd } = data;
      const { data: r, error } = await supabase
        .from("company_contacts")
        .update(upd as never)
        .eq("id", id)
        .select()
        .single();
      if (error) throw error;
      out = r;
    } else {
      const { id: _drop, ...ins } = data;
      const { data: r, error } = await supabase
        .from("company_contacts")
        .insert(ins as never)
        .select()
        .single();
      if (error) throw error;
      out = r;
    }
    await writeAudit(
      supabase,
      userId,
      data.id ? "contact.update" : "contact.create",
      "company_contact",
      out.id,
      { name: out.full_name },
    );
    return out;
  });

export const deleteContact = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) => z.object({ id: z.string().uuid() }).parse(d))
  .handler(async ({ data, context }) => {
    const { supabase, userId } = context;
    const { error } = await supabase.from("company_contacts").delete().eq("id", data.id);
    if (error) throw error;
    await writeAudit(supabase, userId, "contact.delete", "company_contact", data.id, {});
    return { ok: true };
  });

// ---------- Credit check ----------
export const checkCredit = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) =>
    z.object({ company_id: z.string().uuid(), amount: z.number().min(0).default(0) }).parse(d),
  )
  .handler(async ({ data, context }) => {
    const { supabase } = context;
    const { data: c, error } = await supabase
      .from("companies")
      .select("credit_limit")
      .eq("id", data.company_id)
      .single();
    if (error) throw error;
    const { data: invs } = await supabase
      .from("invoices")
      .select("total,status")
      .eq("company_id", data.company_id);
    const outstanding = (invs ?? [])
      .filter((i: any) => i.status !== "void" && i.status !== "paid")
      .reduce((s: number, i: any) => s + Number(i.total ?? 0), 0);
    const limit = Number(c.credit_limit ?? 0);
    return {
      limit,
      outstanding,
      available: limit - outstanding,
      ok: outstanding + data.amount <= limit || limit === 0,
    };
  });

// ---------- Monthly statement ----------
export const generateStatement = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) =>
    z
      .object({
        company_id: z.string().uuid(),
        period_start: z.string(),
        period_end: z.string(),
      })
      .parse(d),
  )
  .handler(async ({ data, context }) => {
    const { supabase, userId } = context;
    const { data: invs, error } = await supabase
      .from("invoices")
      .select("id,total,taxable_amount,cgst,sgst,igst,status")
      .eq("company_id", data.company_id)
      .gte("issued_at", data.period_start)
      .lte("issued_at", data.period_end + "T23:59:59");
    if (error) throw error;
    const active = (invs ?? []).filter((i: any) => i.status !== "void");
    const totals = active.reduce(
      (s: any, i: any) => ({
        taxable: s.taxable + Number(i.taxable_amount ?? 0),
        tax: s.tax + Number(i.cgst ?? 0) + Number(i.sgst ?? 0) + Number(i.igst ?? 0),
        total: s.total + Number(i.total ?? 0),
        outstanding: s.outstanding + (i.status !== "paid" ? Number(i.total ?? 0) : 0),
      }),
      { taxable: 0, tax: 0, total: 0, outstanding: 0 },
    );

    const { data: stmt, error: upErr } = await supabase
      .from("corporate_statements")
      .upsert(
        {
          company_id: data.company_id,
          period_start: data.period_start,
          period_end: data.period_end,
          invoice_count: active.length,
          taxable_amount: totals.taxable,
          tax_amount: totals.tax,
          total: totals.total,
          outstanding: totals.outstanding,
          status: "generated",
          generated_by: userId,
        } as never,
        { onConflict: "company_id,period_start,period_end" },
      )
      .select()
      .single();
    if (upErr) throw upErr;

    await supabase
      .from("invoices")
      .update({ statement_id: stmt.id } as never)
      .eq("company_id", data.company_id)
      .in(
        "id",
        active.map((i: any) => i.id),
      );

    await writeAudit(supabase, userId, "statement.generate", "corporate_statement", stmt.id, {
      period_start: data.period_start,
      period_end: data.period_end,
    });
    return stmt;
  });

// Load a statement + its invoices for PDF/CSV export
export const getStatement = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) => z.object({ id: z.string().uuid() }).parse(d))
  .handler(async ({ data, context }) => {
    const { supabase } = context;
    const { data: stmt, error } = await supabase
      .from("corporate_statements")
      .select("*, companies(*)")
      .eq("id", data.id)
      .single();
    if (error) throw error;
    const { data: invs } = await supabase
      .from("invoices")
      .select("*")
      .eq("statement_id", data.id)
      .order("issued_at");
    const { data: settings } = await supabase
      .from("hotel_settings")
      .select("*")
      .eq("singleton", true)
      .maybeSingle();
    return { statement: stmt, invoices: invs ?? [], settings };
  });

export const logStatementExport = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) =>
    z.object({ id: z.string().uuid(), format: z.enum(["pdf", "csv"]).default("pdf") }).parse(d),
  )
  .handler(async ({ data, context }) => {
    await writeAudit(
      context.supabase,
      context.userId,
      "statement.export",
      "corporate_statement",
      data.id,
      { format: data.format },
    );
    return { ok: true };
  });
