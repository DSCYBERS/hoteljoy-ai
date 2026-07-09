import { createFileRoute } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { gstSalesReport, revenueReport, corporateSalesReport, guestRegister, logReportExport } from "@/lib/reports.functions";
import { getHotelSettings } from "@/lib/gst.functions";
import { PageHeader } from "@/components/page-header";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { useState } from "react";
import { Download, FileSpreadsheet, FileText } from "lucide-react";
import { toast } from "sonner";

export const Route = createFileRoute("/_authenticated/reports")({
  component: ReportsPage,
});

function inr(n: number) { return "₹" + Number(n).toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 }); }

function download(blob: Blob, filename: string) {
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = filename;
  a.click();
  URL.revokeObjectURL(a.href);
}

function csv(rows: Record<string, any>[], filename: string) {
  if (!rows.length) return;
  const keys = Object.keys(rows[0]);
  const esc = (v: any) => `"${String(v ?? "").replace(/"/g, '""')}"`;
  const body = [keys.join(","), ...rows.map(r => keys.map(k => esc(r[k])).join(","))].join("\n");
  download(new Blob([body], { type: "text/csv" }), filename);
}

async function xlsx(rows: Record<string, any>[], filename: string, sheetName = "Sheet1") {
  if (!rows.length) return;
  const XLSX = await import("xlsx");
  const ws = XLSX.utils.json_to_sheet(rows);
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, sheetName);
  const buf = XLSX.write(wb, { bookType: "xlsx", type: "array" });
  download(new Blob([buf], { type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" }), filename);
}


function ReportsPage() {
  const now = new Date();
  const monthStart = new Date(now.getFullYear(), now.getMonth(), 1).toISOString().slice(0, 10);
  const today = now.toISOString().slice(0, 10);
  const [from, setFrom] = useState(monthStart);
  const [to, setTo] = useState(today);

  const gstFn = useServerFn(gstSalesReport);
  const revFn = useServerFn(revenueReport);
  const corpFn = useServerFn(corporateSalesReport);
  const regFn = useServerFn(guestRegister);
  const settingsFn = useServerFn(getHotelSettings);
  const logExport = useServerFn(logReportExport);

  const gst = useQuery({ queryKey: ["report-gst", from, to], queryFn: () => gstFn({ data: { from, to } }) });
  const rev = useQuery({ queryKey: ["report-rev", from, to], queryFn: () => revFn({ data: { from, to } }) });
  const corp = useQuery({ queryKey: ["report-corp", from, to], queryFn: () => corpFn({ data: { from, to } }) });
  const reg = useQuery({ queryKey: ["report-reg", from, to], queryFn: () => regFn({ data: { from, to } }) });
  const settings = useQuery({ queryKey: ["hotel_settings"], queryFn: () => settingsFn() });

  async function exportReport(report: string, format: "csv" | "xlsx" | "pdf", action: () => void | Promise<void>) {
    try {
      await action();
      await logExport({ data: { report, format, from, to } });
    } catch (e: any) {
      toast.error(e?.message ?? "Export failed");
    }
  }

  async function gstPdf() {
    if (!gst.data) return;
    const { renderGstReportPdf } = await import("@/lib/reports-pdf");
    const blob = await renderGstReportPdf(gst.data, { from, to }, settings.data);
    download(blob, `gst-sales-${from}-${to}.pdf`);
  }


  return (
    <div>
      <PageHeader title="Reports" description="GST sales, revenue, corporate, guest register." />
      <div className="mb-6 flex flex-wrap items-end gap-3 rounded-xl border bg-card p-4">
        <div><Label className="text-xs">From</Label><Input type="date" value={from} onChange={(e) => setFrom(e.target.value)} /></div>
        <div><Label className="text-xs">To</Label><Input type="date" value={to} onChange={(e) => setTo(e.target.value)} /></div>
      </div>

      <Tabs defaultValue="gst" className="space-y-4">
        <TabsList>
          <TabsTrigger value="gst">GST Sales</TabsTrigger>
          <TabsTrigger value="rev">Revenue</TabsTrigger>
          <TabsTrigger value="corp">Corporate</TabsTrigger>
          <TabsTrigger value="reg">Guest Register</TabsTrigger>
        </TabsList>

        <TabsContent value="gst">
          <div className="rounded-xl border bg-card p-6">
            <div className="mb-4 flex items-center justify-between">
              <div>
                <h3 className="font-display text-lg font-semibold">GSTR-1 Sales</h3>
                <p className="text-sm text-muted-foreground">Taxable {inr(gst.data?.totals.taxable ?? 0)} · CGST {inr(gst.data?.totals.cgst ?? 0)} · SGST {inr(gst.data?.totals.sgst ?? 0)} · IGST {inr(gst.data?.totals.igst ?? 0)} · Total {inr(gst.data?.totals.total ?? 0)}</p>
              </div>
              <div className="flex gap-2">
                <Button variant="outline" size="sm" onClick={() => exportReport("gst_sales", "csv", () => csv(gst.data?.rows ?? [], `gst-sales-${from}-${to}.csv`))}><Download className="mr-1 h-4 w-4" /> CSV</Button>
                <Button variant="outline" size="sm" onClick={() => exportReport("gst_sales", "xlsx", () => xlsx(gst.data?.rows ?? [], `gst-sales-${from}-${to}.xlsx`, "GSTR-1"))}><FileSpreadsheet className="mr-1 h-4 w-4" /> Excel</Button>
                <Button variant="outline" size="sm" onClick={() => exportReport("gst_sales", "pdf", gstPdf)}><FileText className="mr-1 h-4 w-4" /> PDF</Button>
              </div>

            </div>
            <div className="grid grid-cols-2 gap-4 mb-4">
              <SummaryCard title="B2B" data={gst.data?.b2b_totals} />
              <SummaryCard title="B2C" data={gst.data?.b2c_totals} />
            </div>
            <div className="rounded-lg border overflow-x-auto">
              <Table>
                <TableHeader><TableRow>
                  <TableHead>Invoice</TableHead><TableHead>Date</TableHead><TableHead>Party</TableHead><TableHead>GSTIN</TableHead><TableHead>POS</TableHead>
                  <TableHead className="text-right">Taxable</TableHead><TableHead className="text-right">CGST</TableHead><TableHead className="text-right">SGST</TableHead><TableHead className="text-right">IGST</TableHead><TableHead className="text-right">Total</TableHead>
                </TableRow></TableHeader>
                <TableBody>
                  {(gst.data?.rows ?? []).map((r: any) => (
                    <TableRow key={r.invoice_number}>
                      <TableCell className="font-mono text-xs">{r.invoice_number}</TableCell>
                      <TableCell>{new Date(r.issued_at).toLocaleDateString("en-IN")}</TableCell>
                      <TableCell>{r.bill_to_name}</TableCell>
                      <TableCell className="font-mono text-xs">{r.bill_to_gstin ?? "—"}</TableCell>
                      <TableCell>{r.place_of_supply} <Badge variant="secondary" className="ml-1">{r.is_interstate ? "Inter" : "Intra"}</Badge></TableCell>
                      <TableCell className="text-right">{inr(r.taxable_amount)}</TableCell>
                      <TableCell className="text-right">{inr(r.cgst)}</TableCell>
                      <TableCell className="text-right">{inr(r.sgst)}</TableCell>
                      <TableCell className="text-right">{inr(r.igst)}</TableCell>
                      <TableCell className="text-right font-medium">{inr(r.total)}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          </div>
        </TabsContent>

        <TabsContent value="rev">
          <div className="rounded-xl border bg-card p-6">
            <div className="mb-4 flex items-center justify-between">
              <h3 className="font-display text-lg font-semibold">Daily revenue</h3>
              <div className="flex gap-2">
                <Button variant="outline" size="sm" onClick={() => exportReport("revenue", "csv", () => csv(rev.data ?? [], `revenue-${from}-${to}.csv`))}><Download className="mr-1 h-4 w-4" /> CSV</Button>
                <Button variant="outline" size="sm" onClick={() => exportReport("revenue", "xlsx", () => xlsx(rev.data ?? [], `revenue-${from}-${to}.xlsx`, "Revenue"))}><FileSpreadsheet className="mr-1 h-4 w-4" /> Excel</Button>
              </div>

            </div>
            <div className="rounded-lg border overflow-x-auto">
              <Table>
                <TableHeader><TableRow><TableHead>Day</TableHead><TableHead className="text-right">Individual</TableHead><TableHead className="text-right">Corporate</TableHead><TableHead className="text-right">Total</TableHead></TableRow></TableHeader>
                <TableBody>
                  {(rev.data ?? []).map((r: any) => (
                    <TableRow key={r.day}>
                      <TableCell>{r.day}</TableCell>
                      <TableCell className="text-right">{inr(r.individual)}</TableCell>
                      <TableCell className="text-right">{inr(r.corporate)}</TableCell>
                      <TableCell className="text-right font-medium">{inr(r.total)}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          </div>
        </TabsContent>

        <TabsContent value="corp">
          <div className="rounded-xl border bg-card p-6">
            <div className="mb-4 flex items-center justify-between">
              <h3 className="font-display text-lg font-semibold">Corporate sales by client</h3>
              <div className="flex gap-2">
                <Button variant="outline" size="sm" onClick={() => exportReport("corporate", "csv", () => csv(corp.data ?? [], `corporate-${from}-${to}.csv`))}><Download className="mr-1 h-4 w-4" /> CSV</Button>
                <Button variant="outline" size="sm" onClick={() => exportReport("corporate", "xlsx", () => xlsx(corp.data ?? [], `corporate-${from}-${to}.xlsx`, "Corporate"))}><FileSpreadsheet className="mr-1 h-4 w-4" /> Excel</Button>
              </div>

            </div>
            <div className="rounded-lg border overflow-x-auto">
              <Table>
                <TableHeader><TableRow><TableHead>Company</TableHead><TableHead className="text-right">Invoices</TableHead><TableHead className="text-right">Taxable</TableHead><TableHead className="text-right">Tax</TableHead><TableHead className="text-right">Total</TableHead><TableHead className="text-right">Outstanding</TableHead></TableRow></TableHeader>
                <TableBody>
                  {(corp.data ?? []).map((r: any) => (
                    <TableRow key={r.company_id}>
                      <TableCell className="font-medium">{r.name}</TableCell>
                      <TableCell className="text-right">{r.invoice_count}</TableCell>
                      <TableCell className="text-right">{inr(r.taxable)}</TableCell>
                      <TableCell className="text-right">{inr(r.tax)}</TableCell>
                      <TableCell className="text-right font-medium">{inr(r.total)}</TableCell>
                      <TableCell className="text-right">{inr(r.outstanding)}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          </div>
        </TabsContent>

        <TabsContent value="reg">
          <div className="rounded-xl border bg-card p-6">
            <div className="mb-4 flex items-center justify-between">
              <div>
                <h3 className="font-display text-lg font-semibold">Guest register (Form F)</h3>
                <p className="text-sm text-muted-foreground">Guests with check-in in range.</p>
              </div>
              {(() => {
                const rows = (reg.data ?? []).map((r: any) => ({
                  check_in: r.check_in, check_out: r.check_out, guest: r.guests?.full_name, id_type: r.guests?.id_type, id_number: r.guests?.id_number,
                  nationality: r.guests?.nationality, phone: r.guests?.phone, room: r.rooms?.number, status: r.status, total: r.total,
                }));
                return (
                  <div className="flex gap-2">
                    <Button variant="outline" size="sm" onClick={() => exportReport("guest_register", "csv", () => csv(rows, `guest-register-${from}-${to}.csv`))}><Download className="mr-1 h-4 w-4" /> CSV</Button>
                    <Button variant="outline" size="sm" onClick={() => exportReport("guest_register", "xlsx", () => xlsx(rows, `guest-register-${from}-${to}.xlsx`, "Guests"))}><FileSpreadsheet className="mr-1 h-4 w-4" /> Excel</Button>
                  </div>
                );
              })()}

            </div>
            <div className="rounded-lg border overflow-x-auto">
              <Table>
                <TableHeader><TableRow><TableHead>Check-in</TableHead><TableHead>Check-out</TableHead><TableHead>Guest</TableHead><TableHead>ID</TableHead><TableHead>Room</TableHead><TableHead>Status</TableHead></TableRow></TableHeader>
                <TableBody>
                  {(reg.data ?? []).map((r: any) => (
                    <TableRow key={r.id}>
                      <TableCell>{r.check_in}</TableCell>
                      <TableCell>{r.check_out}</TableCell>
                      <TableCell>{r.guests?.full_name}<div className="text-xs text-muted-foreground">{r.guests?.phone}</div></TableCell>
                      <TableCell>{r.guests?.id_type} {r.guests?.id_number}</TableCell>
                      <TableCell>{r.rooms?.number}</TableCell>
                      <TableCell><Badge variant="secondary">{r.status}</Badge></TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          </div>
        </TabsContent>
      </Tabs>
    </div>
  );
}

function SummaryCard({ title, data }: { title: string; data: any }) {
  return (
    <div className="rounded-lg border p-4">
      <div className="text-xs uppercase text-muted-foreground mb-2">{title}</div>
      <div className="grid grid-cols-2 gap-y-1 text-sm">
        <div className="text-muted-foreground">Taxable</div><div className="text-right">{inr(data?.taxable ?? 0)}</div>
        <div className="text-muted-foreground">CGST</div><div className="text-right">{inr(data?.cgst ?? 0)}</div>
        <div className="text-muted-foreground">SGST</div><div className="text-right">{inr(data?.sgst ?? 0)}</div>
        <div className="text-muted-foreground">IGST</div><div className="text-right">{inr(data?.igst ?? 0)}</div>
        <div className="font-medium">Total</div><div className="text-right font-medium">{inr(data?.total ?? 0)}</div>
      </div>
    </div>
  );
}
