import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { z } from "zod";
import { writeAudit } from "./audit.server";

export const logReportExport = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) => z.object({
    report: z.string().max(60),
    format: z.enum(["csv", "xlsx", "pdf"]),
    from: z.string().optional(),
    to: z.string().optional(),
  }).parse(d))
  .handler(async ({ data, context }) => {
    await writeAudit(context.supabase, context.userId, "report.export", "report", null, data);
    return { ok: true };
  });


const range = z.object({
  from: z.string(),
  to: z.string(),
});

// GST Sales — GSTR-1 shape (B2B / B2C summary)
export const gstSalesReport = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) => range.parse(d))
  .handler(async ({ data, context }) => {
    const { data: rows, error } = await context.supabase.from("invoices")
      .select("invoice_number,issued_at,bill_to_name,bill_to_gstin,place_of_supply,place_of_supply_code,is_interstate,taxable_amount,cgst,sgst,igst,total,status,bill_to_type")
      .gte("issued_at", data.from).lte("issued_at", data.to + "T23:59:59")
      .neq("status", "void")
      .order("issued_at");
    if (error) throw error;
    const b2b = (rows ?? []).filter((r: any) => r.bill_to_gstin);
    const b2c = (rows ?? []).filter((r: any) => !r.bill_to_gstin);
    const sum = (arr: any[]) => arr.reduce((s: any, r: any) => ({
      taxable: s.taxable + Number(r.taxable_amount ?? 0),
      cgst: s.cgst + Number(r.cgst ?? 0),
      sgst: s.sgst + Number(r.sgst ?? 0),
      igst: s.igst + Number(r.igst ?? 0),
      total: s.total + Number(r.total ?? 0),
    }), { taxable: 0, cgst: 0, sgst: 0, igst: 0, total: 0 });
    return { rows: rows ?? [], b2b, b2c, totals: sum(rows ?? []), b2b_totals: sum(b2b), b2c_totals: sum(b2c) };
  });

// Daily revenue + occupancy
export const revenueReport = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) => range.parse(d))
  .handler(async ({ data, context }) => {
    const { data: invs, error } = await context.supabase.from("invoices")
      .select("issued_at,total,status,bill_to_type")
      .gte("issued_at", data.from).lte("issued_at", data.to + "T23:59:59")
      .neq("status", "void");
    if (error) throw error;
    const byDay = new Map<string, { day: string; total: number; corporate: number; individual: number }>();
    (invs ?? []).forEach((i: any) => {
      const day = String(i.issued_at).slice(0, 10);
      const row = byDay.get(day) ?? { day, total: 0, corporate: 0, individual: 0 };
      row.total += Number(i.total ?? 0);
      if (i.bill_to_type === "company") row.corporate += Number(i.total ?? 0);
      else row.individual += Number(i.total ?? 0);
      byDay.set(day, row);
    });
    return Array.from(byDay.values()).sort((a, b) => a.day.localeCompare(b.day));
  });

// Guest register (Form F-ready)
export const guestRegister = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) => range.parse(d))
  .handler(async ({ data, context }) => {
    const { data: rows, error } = await context.supabase.from("reservations")
      .select("id,check_in,check_out,status,total,guests(full_name,email,phone,id_type,id_number,address,nationality),rooms(number)")
      .gte("check_in", data.from).lte("check_in", data.to)
      .order("check_in");
    if (error) throw error;
    return rows ?? [];
  });

// Corporate sales
export const corporateSalesReport = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) => range.parse(d))
  .handler(async ({ data, context }) => {
    const { data: invs, error } = await context.supabase.from("invoices")
      .select("issued_at,total,taxable_amount,cgst,sgst,igst,status,company_id,companies(name)")
      .eq("bill_to_type", "company")
      .gte("issued_at", data.from).lte("issued_at", data.to + "T23:59:59")
      .neq("status", "void");
    if (error) throw error;
    const byCompany = new Map<string, any>();
    (invs ?? []).forEach((i: any) => {
      const key = i.company_id ?? "unknown";
      const cur = byCompany.get(key) ?? { company_id: key, name: i.companies?.name ?? "Unknown", invoice_count: 0, taxable: 0, tax: 0, total: 0, outstanding: 0 };
      cur.invoice_count += 1;
      cur.taxable += Number(i.taxable_amount ?? 0);
      cur.tax += Number(i.cgst ?? 0) + Number(i.sgst ?? 0) + Number(i.igst ?? 0);
      cur.total += Number(i.total ?? 0);
      if (i.status !== "paid") cur.outstanding += Number(i.total ?? 0);
      byCompany.set(key, cur);
    });
    return Array.from(byCompany.values()).sort((a, b) => b.total - a.total);
  });

// Corporate dashboard KPIs
export const corporateDashboard = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { data: invs, error } = await context.supabase.from("invoices")
      .select("issued_at,total,cgst,sgst,igst,status,company_id,bill_to_type,companies(name)")
      .neq("status", "void");
    if (error) throw error;
    const corp = (invs ?? []).filter((i: any) => i.bill_to_type === "company");
    const now = new Date();
    const monthStart = new Date(now.getFullYear(), now.getMonth(), 1).toISOString();
    const mtdCorporate = corp.filter((i: any) => i.issued_at >= monthStart).reduce((s: number, i: any) => s + Number(i.total ?? 0), 0);
    const mtdGst = (invs ?? []).filter((i: any) => i.issued_at >= monthStart)
      .reduce((s: number, i: any) => s + Number(i.cgst ?? 0) + Number(i.sgst ?? 0) + Number(i.igst ?? 0), 0);
    const outstanding = corp.filter((i: any) => i.status !== "paid").reduce((s: number, i: any) => s + Number(i.total ?? 0), 0);

    const byCompany = new Map<string, { name: string; total: number }>();
    corp.forEach((i: any) => {
      const key = i.company_id ?? "-";
      const cur = byCompany.get(key) ?? { name: i.companies?.name ?? "Unknown", total: 0 };
      cur.total += Number(i.total ?? 0);
      byCompany.set(key, cur);
    });
    const topClients = Array.from(byCompany.values()).sort((a, b) => b.total - a.total).slice(0, 5);

    // 30-day corporate trend
    const byDay = new Map<string, number>();
    corp.forEach((i: any) => {
      const day = String(i.issued_at).slice(0, 10);
      byDay.set(day, (byDay.get(day) ?? 0) + Number(i.total ?? 0));
    });
    const trend = Array.from(byDay.entries()).map(([day, total]) => ({ day, total })).sort((a, b) => a.day.localeCompare(b.day)).slice(-30);

    return { mtdCorporate, mtdGst, outstanding, corpInvoiceCount: corp.length, topClients, trend };
  });
