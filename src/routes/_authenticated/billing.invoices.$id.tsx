import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { getInvoice, voidInvoice } from "@/lib/gst.functions";
import { PageHeader } from "@/components/page-header";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { toast } from "sonner";
import { ArrowLeft, Download, Ban } from "lucide-react";
import { useState } from "react";
import { format } from "date-fns";

export const Route = createFileRoute("/_authenticated/billing/invoices/$id")({
  component: InvoiceDetail,
});

const inr = (n: number) => "₹" + Number(n || 0).toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 });

function InvoiceDetail() {
  const { id } = Route.useParams();
  const load = useServerFn(getInvoice);
  const doVoid = useServerFn(voidInvoice);
  const qc = useQueryClient();
  const { data, isLoading } = useQuery({ queryKey: ["invoice", id], queryFn: () => load({ data: { id } }) });
  const [downloading, setDownloading] = useState(false);

  const voidMut = useMutation({
    mutationFn: () => doVoid({ data: { id, reason: "Cancelled by user" } }),
    onSuccess: () => { toast.success("Invoice voided"); qc.invalidateQueries({ queryKey: ["invoice", id] }); qc.invalidateQueries({ queryKey: ["invoices"] }); },
    onError: (e: any) => toast.error(e.message),
  });

  async function download() {
    if (!data) return;
    setDownloading(true);
    try {
      const { renderInvoicePdf } = await import("@/lib/invoice-pdf");
      const blob = await renderInvoicePdf(data.invoice, data.lines, data.settings);
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url; a.download = `${data.invoice.invoice_number.replace(/\//g, "-")}.pdf`;
      a.click(); URL.revokeObjectURL(url);
    } catch (e: any) { toast.error(e.message ?? "PDF failed"); }
    finally { setDownloading(false); }
  }

  if (isLoading || !data) return <div className="p-8 text-sm text-muted-foreground">Loading…</div>;
  const { invoice: inv, lines, settings } = data;

  return (
    <div>
      <Link to="/billing/invoices" className="inline-flex items-center text-sm text-muted-foreground hover:text-foreground mb-3">
        <ArrowLeft className="mr-1 h-4 w-4" /> Invoices
      </Link>
      <PageHeader title={inv.invoice_number} description={`Issued ${format(new Date(inv.issued_at), "PPP")} · FY ${inv.financial_year}`}
        actions={
          <div className="flex gap-2">
            <Button onClick={download} disabled={downloading}><Download className="mr-2 h-4 w-4" /> {downloading ? "Rendering…" : "Download PDF"}</Button>
            {inv.status !== "void" && (
              <Button variant="outline" onClick={() => confirm("Void this invoice?") && voidMut.mutate()} disabled={voidMut.isPending}>
                <Ban className="mr-2 h-4 w-4" /> Void
              </Button>
            )}
          </div>
        }
      />

      <div className="grid gap-4 lg:grid-cols-3">
        <section className="lg:col-span-2 rounded-xl border bg-card p-6">
          <div className="flex justify-between items-start mb-6">
            <div>
              <h2 className="font-display text-xl font-semibold">{settings?.legal_name}</h2>
              <div className="text-sm text-muted-foreground">{settings?.address}</div>
              {settings?.gstin && <div className="text-xs mt-1">GSTIN: <span className="font-mono">{settings.gstin}</span></div>}
            </div>
            <Badge className={inv.status === "void" ? "bg-destructive/15 text-destructive" : inv.status === "paid" ? "bg-success/15 text-success" : "bg-primary/10 text-primary"}>
              {inv.status.toUpperCase()}
            </Badge>
          </div>

          <div className="grid grid-cols-2 gap-6 mb-6 pb-6 border-b">
            <div>
              <div className="text-xs uppercase text-muted-foreground mb-1">Bill To</div>
              <div className="font-medium">{inv.bill_to_name}</div>
              {inv.bill_to_gstin && <div className="text-xs font-mono mt-1">GSTIN: {inv.bill_to_gstin}</div>}
              {inv.bill_to_address && <div className="text-xs text-muted-foreground mt-1">{inv.bill_to_address}</div>}
            </div>
            <div>
              <div className="text-xs uppercase text-muted-foreground mb-1">Supply</div>
              <div className="text-sm">{inv.place_of_supply} ({inv.place_of_supply_code})</div>
              <div className="text-xs text-muted-foreground">{inv.is_interstate ? "Inter-state · IGST" : "Intra-state · CGST+SGST"}</div>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="border-b text-xs uppercase text-muted-foreground">
                <tr><th className="text-left py-2">Description</th><th>HSN/SAC</th><th className="text-right">Qty</th><th className="text-right">Price</th><th className="text-right">GST%</th><th className="text-right">Tax</th><th className="text-right">Total</th></tr>
              </thead>
              <tbody>
                {lines.map((l: any) => (
                  <tr key={l.id} className="border-b last:border-0">
                    <td className="py-2">{l.description}</td>
                    <td className="text-xs font-mono">{l.hsn_sac}</td>
                    <td className="text-right tabular-nums">{Number(l.quantity)}</td>
                    <td className="text-right tabular-nums">{inr(l.unit_price)}</td>
                    <td className="text-right tabular-nums">{Number(l.rate)}%</td>
                    <td className="text-right tabular-nums">{inr(Number(l.cgst) + Number(l.sgst) + Number(l.igst))}</td>
                    <td className="text-right tabular-nums font-medium">{inr(l.total)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="flex justify-end mt-6">
            <div className="w-64 space-y-1 text-sm">
              <Row l="Taxable" v={inr(inv.taxable_amount)} />
              {Number(inv.cgst) > 0 && <Row l="CGST" v={inr(inv.cgst)} />}
              {Number(inv.sgst) > 0 && <Row l="SGST" v={inr(inv.sgst)} />}
              {Number(inv.igst) > 0 && <Row l="IGST" v={inr(inv.igst)} />}
              {Number(inv.service_charge) > 0 && <Row l="Service Charge" v={inr(inv.service_charge)} />}
              {Number(inv.discount) > 0 && <Row l="Discount" v={"- " + inr(inv.discount)} />}
              <div className="flex justify-between pt-2 mt-2 border-t font-semibold text-base">
                <span>Grand Total</span><span className="tabular-nums">{inr(inv.total)}</span>
              </div>
            </div>
          </div>
        </section>

        <aside className="space-y-4">
          <div className="rounded-xl border bg-card p-4">
            <div className="text-xs uppercase text-muted-foreground mb-2">Metadata</div>
            <div className="text-sm space-y-1">
              <div className="flex justify-between"><span className="text-muted-foreground">Version</span><span>v{inv.version}</span></div>
              <div className="flex justify-between"><span className="text-muted-foreground">FY</span><span>{inv.financial_year}</span></div>
              <div className="flex justify-between"><span className="text-muted-foreground">Currency</span><span>{inv.currency}</span></div>
            </div>
          </div>
          {inv.notes && (
            <div className="rounded-xl border bg-card p-4">
              <div className="text-xs uppercase text-muted-foreground mb-2">Notes</div>
              <div className="text-sm whitespace-pre-wrap">{inv.notes}</div>
            </div>
          )}
        </aside>
      </div>
    </div>
  );
}

function Row({ l, v }: { l: string; v: string }) {
  return <div className="flex justify-between"><span className="text-muted-foreground">{l}</span><span className="tabular-nums">{v}</span></div>;
}
