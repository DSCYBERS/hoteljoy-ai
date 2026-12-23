import { createFileRoute, Link, Outlet, useRouterState } from "@tanstack/react-router";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { listInvoices, createInvoice, listServices, getHotelSettings } from "@/lib/gst.functions";
import { listGuests, listReservations } from "@/lib/hotel.functions";
import { listCompanies, checkCredit } from "@/lib/corporate.functions";
import { PageHeader } from "@/components/page-header";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useMemo, useState } from "react";
import { toast } from "sonner";
import { FileText, Plus, Trash2 } from "lucide-react";
import { format } from "date-fns";

export const Route = createFileRoute("/_authenticated/billing/invoices")({
  component: InvoicesRouteShell,
});

function InvoicesRouteShell() {
  const pathname = useRouterState({ select: (s) => s.location.pathname }).replace(/\/+$/, "") || "/";
  if (pathname !== "/billing/invoices") return <Outlet />;
  return <InvoicesPage />;
}

const inr = (n: number) => "₹" + Number(n || 0).toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 });

function InvoicesPage() {
  const load = useServerFn(listInvoices);
  const [q, setQ] = useState("");
  const [status, setStatus] = useState<string>("all");
  const { data } = useQuery({ queryKey: ["invoices", q, status], queryFn: () => load({ data: { q: q || undefined, status: status === "all" ? undefined : status } }) });

  return (
    <div>
      <PageHeader title="Invoices" description="GST-compliant tax invoices."
        actions={<NewInvoiceDialog />}
      />
      <div className="mb-4 flex flex-wrap gap-3">
        <Input placeholder="Search invoice #, name, GSTIN…" value={q} onChange={(e) => setQ(e.target.value)} className="max-w-md" />
        <Select value={status} onValueChange={setStatus}>
          <SelectTrigger className="w-40"><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All statuses</SelectItem>
            <SelectItem value="issued">Issued</SelectItem>
            <SelectItem value="paid">Paid</SelectItem>
            <SelectItem value="void">Void</SelectItem>
          </SelectContent>
        </Select>
      </div>
      <div className="rounded-xl border bg-card overflow-x-auto">
        <Table>
          <TableHeader><TableRow>
            <TableHead>Invoice #</TableHead><TableHead>Date</TableHead><TableHead>Bill to</TableHead>
            <TableHead>GSTIN</TableHead><TableHead className="text-right">Taxable</TableHead>
            <TableHead className="text-right">GST</TableHead><TableHead className="text-right">Total</TableHead>
            <TableHead>Status</TableHead><TableHead></TableHead>
          </TableRow></TableHeader>
          <TableBody>
            {(data ?? []).length === 0 && (
              <TableRow><TableCell colSpan={9} className="py-10 text-center text-sm text-muted-foreground">No invoices yet.</TableCell></TableRow>
            )}
            {(data ?? []).map((r: any) => (
              <TableRow key={r.id}>
                <TableCell className="font-mono text-xs">{r.invoice_number}</TableCell>
                <TableCell className="text-xs">{format(new Date(r.issued_at), "dd MMM yyyy")}</TableCell>
                <TableCell className="font-medium">{r.bill_to_name ?? r.guests?.full_name ?? "—"}</TableCell>
                <TableCell className="text-xs text-muted-foreground">{r.bill_to_gstin ?? "—"}</TableCell>
                <TableCell className="text-right tabular-nums">{inr(r.taxable_amount)}</TableCell>
                <TableCell className="text-right tabular-nums">{inr(Number(r.cgst) + Number(r.sgst) + Number(r.igst))}</TableCell>
                <TableCell className="text-right tabular-nums font-medium">{inr(r.total)}</TableCell>
                <TableCell><StatusBadge s={r.status} /></TableCell>
                <TableCell className="text-right">
                  <Link to="/billing/invoices/$id" params={{ id: r.id }}>
                    <Button variant="ghost" size="sm"><FileText className="h-4 w-4" /></Button>
                  </Link>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>
    </div>
  );
}

function StatusBadge({ s }: { s: string }) {
  const map: Record<string, string> = {
    issued: "bg-primary/10 text-primary",
    paid: "bg-success/15 text-success",
    void: "bg-destructive/15 text-destructive",
  };
  return <Badge className={map[s] ?? ""}>{s}</Badge>;
}

type Line = { service_id: string | null; description: string; hsn_sac: string; quantity: number; unit_price: number; discount: number; rate: number };

function NewInvoiceDialog() {
  const [open, setOpen] = useState(false);
  const qc = useQueryClient();
  const getSvc = useServerFn(listServices);
  const getSet = useServerFn(getHotelSettings);
  const getG = useServerFn(listGuests);
  const getR = useServerFn(listReservations);
  const getCo = useServerFn(listCompanies);
  const checkCr = useServerFn(checkCredit);
  const create = useServerFn(createInvoice);

  const { data: services } = useQuery({ queryKey: ["services"], queryFn: () => getSvc(), enabled: open });
  const { data: settings } = useQuery({ queryKey: ["hotel_settings"], queryFn: () => getSet(), enabled: open });
  const { data: guests } = useQuery({ queryKey: ["guests"], queryFn: () => getG(), enabled: open });
  const { data: reservations } = useQuery({ queryKey: ["reservations"], queryFn: () => getR(), enabled: open });
  const { data: companies } = useQuery({ queryKey: ["companies"], queryFn: () => getCo({ data: { active: true } }), enabled: open });

  const [billToType, setBillToType] = useState<"guest"|"company">("guest");
  const [billToName, setBillToName] = useState("");
  const [billToGstin, setBillToGstin] = useState("");
  const [billToAddress, setBillToAddress] = useState("");
  const [placeOfSupply, setPos] = useState("");
  const [posCode, setPosCode] = useState("");
  const [guestId, setGuestId] = useState<string | undefined>();
  const [reservationId, setResId] = useState<string | undefined>();
  const [companyId, setCompanyId] = useState<string | undefined>();
  const [poNumber, setPoNumber] = useState("");
  const [costCenter, setCostCenter] = useState("");
  const [department, setDepartment] = useState("");
  const [employeeName, setEmployeeName] = useState("");
  const [override, setOverride] = useState(false);
  const [serviceCharge, setSC] = useState(0);
  const [discount, setDiscount] = useState(0);
  const [notes, setNotes] = useState("");
  const [lines, setLines] = useState<Line[]>([]);

  const isInter = posCode && settings?.state_code && posCode !== settings.state_code;

  const totals = useMemo(() => {
    let taxable = 0, tax = 0;
    lines.forEach(l => {
      const t = Math.max(0, l.quantity * l.unit_price - l.discount);
      taxable += t; tax += (t * l.rate) / 100;
    });
    return { taxable, tax, grand: taxable + tax + serviceCharge - discount };
  }, [lines, serviceCharge, discount]);

  const credit = useQuery({
    queryKey: ["credit-check", companyId, totals.grand],
    queryFn: () => checkCr({ data: { company_id: companyId!, amount: totals.grand } }),
    enabled: billToType === "company" && !!companyId,
  });

  const mut = useMutation({
    mutationFn: (d: any) => create({ data: d }),
    onSuccess: (row: any) => {
      toast.success("Invoice created");
      if (row?._credit_warning) toast.warning(row._credit_warning.message);
      setOpen(false); qc.invalidateQueries({ queryKey: ["invoices"] }); qc.invalidateQueries({ queryKey: ["notifications"] }); reset();
    },
    onError: (e: any) => toast.error(e.message),
  });

  function reset() {
    setLines([]); setBillToName(""); setBillToGstin(""); setBillToAddress("");
    setPos(""); setPosCode(""); setGuestId(undefined); setResId(undefined);
    setCompanyId(undefined); setPoNumber(""); setCostCenter(""); setDepartment(""); setEmployeeName(""); setOverride(false);
    setSC(0); setDiscount(0); setNotes("");
  }


  function addLine() { setLines([...lines, { service_id: null, description: "", hsn_sac: "996311", quantity: 1, unit_price: 0, discount: 0, rate: 18 }]); }
  function updLine(i: number, patch: Partial<Line>) { setLines(lines.map((l, idx) => idx === i ? { ...l, ...patch } : l)); }
  function rmLine(i: number) { setLines(lines.filter((_, idx) => idx !== i)); }
  function pickService(i: number, id: string) {
    const s = (services ?? []).find((x: any) => x.id === id);
    if (!s) return;
    updLine(i, { service_id: s.id, description: s.name, hsn_sac: s.sac_hsn, rate: Number(s.default_rate), unit_price: Number(s.default_price) || lines[i].unit_price });
  }
  function pickGuest(id: string) {
    setGuestId(id);
    const g = (guests ?? []).find((x: any) => x.id === id);
    if (g) { setBillToName(g.full_name); }
  }
  function pickReservation(id: string) {
    setResId(id);
    const r = (reservations ?? []).find((x: any) => x.id === id);
    if (!r) return;
    setGuestId(r.guest_id);
    setBillToName(r.guests?.full_name ?? "");
    if (r.booking_type === "corporate" && r.company_id) {
      pickCompany(r.company_id);
      setPoNumber(r.po_number ?? "");
      setCostCenter(r.cost_center ?? "");
      setDepartment(r.department ?? "");
      setEmployeeName(r.employee_name ?? "");
    }
  }
  function pickCompany(id: string) {
    setCompanyId(id);
    setBillToType("company");
    const c = (companies ?? []).find((x: any) => x.id === id);
    if (c) {
      setBillToName(c.name);
      setBillToGstin(c.gstin ?? "");
      setBillToAddress(c.billing_address ?? c.address ?? "");
      if (c.state) setPos(c.state);
      if (c.state_code) setPosCode(c.state_code);
    }
  }

  function submit(e: React.FormEvent) {
    e.preventDefault();
    if (lines.length === 0) return toast.error("Add at least one line item");
    if (!billToName || !placeOfSupply || !posCode) return toast.error("Fill bill-to and place of supply");
    if (billToType === "company" && !companyId) return toast.error("Select a company for corporate billing");
    mut.mutate({
      reservation_id: reservationId ?? null,
      guest_id: guestId ?? null,
      company_id: billToType === "company" ? companyId : null,
      bill_to_type: billToType,
      bill_to_name: billToName,
      bill_to_gstin: billToGstin || null,
      bill_to_address: billToAddress || null,
      place_of_supply: placeOfSupply,
      place_of_supply_code: posCode,
      service_charge: serviceCharge,
      discount,
      notes: notes || null,
      po_number: poNumber || null,
      cost_center: costCenter || null,
      department: department || null,
      employee_name: employeeName || null,
      override_credit_limit: override,
      lines,
    });
  }


  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild><Button><Plus className="mr-2 h-4 w-4" /> New invoice</Button></DialogTrigger>
      <DialogContent className="max-w-4xl max-h-[92vh] overflow-y-auto">
        <DialogHeader><DialogTitle>New tax invoice</DialogTitle></DialogHeader>
        <form onSubmit={submit} className="space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <div><Label>Reservation (optional)</Label>
              <Select value={reservationId} onValueChange={pickReservation}>
                <SelectTrigger><SelectValue placeholder="Walk-in / none" /></SelectTrigger>
                <SelectContent>{(reservations ?? []).map((r: any) => (
                  <SelectItem key={r.id} value={r.id}>{r.guests?.full_name} · {r.check_in}</SelectItem>
                ))}</SelectContent>
              </Select>
            </div>
            <div><Label>Guest</Label>
              <Select value={guestId} onValueChange={pickGuest}>
                <SelectTrigger><SelectValue placeholder="Optional" /></SelectTrigger>
                <SelectContent>{(guests ?? []).map((g: any) => (
                  <SelectItem key={g.id} value={g.id}>{g.full_name}</SelectItem>
                ))}</SelectContent>
              </Select>
            </div>
          </div>

          <div className="rounded-lg border p-3 space-y-3">
            <div className="flex items-center gap-3">
              <Label>Bill to</Label>
              <Select value={billToType} onValueChange={(v) => setBillToType(v as any)}>
                <SelectTrigger className="w-40"><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="guest">Guest</SelectItem>
                  <SelectItem value="company">Company</SelectItem>
                </SelectContent>
              </Select>
            </div>
            {billToType === "company" && (
              <div className="space-y-3 rounded-md bg-muted/30 p-3">
                <div><Label className="text-xs">Company</Label>
                  <Select value={companyId} onValueChange={pickCompany}>
                    <SelectTrigger><SelectValue placeholder="Select corporate client" /></SelectTrigger>
                    <SelectContent>{(companies ?? []).map((c: any) => (
                      <SelectItem key={c.id} value={c.id}>{c.name}{c.gstin ? ` · ${c.gstin}` : ""}</SelectItem>
                    ))}</SelectContent>
                  </Select>
                </div>
                {credit.data && (
                  <div className={`rounded-md border p-2 text-xs ${!credit.data.ok ? "border-destructive bg-destructive/10 text-destructive" : credit.data.limit > 0 && (credit.data.outstanding + totals.grand) / credit.data.limit >= 0.8 ? "border-amber-500/50 bg-amber-500/10 text-amber-900 dark:text-amber-200" : "border-border bg-background"}`}>
                    Limit ₹{Number(credit.data.limit).toLocaleString("en-IN")} · Outstanding ₹{Number(credit.data.outstanding).toLocaleString("en-IN")} · After this ₹{(Number(credit.data.outstanding) + totals.grand).toLocaleString("en-IN")}
                    {!credit.data.ok && (
                      <label className="mt-2 flex items-center gap-2">
                        <input type="checkbox" checked={override} onChange={(e) => setOverride(e.target.checked)} />
                        Override credit limit for this invoice
                      </label>
                    )}
                  </div>
                )}
                <div className="grid grid-cols-2 gap-3">
                  <div><Label className="text-xs">PO number</Label><Input value={poNumber} onChange={(e) => setPoNumber(e.target.value)} /></div>
                  <div><Label className="text-xs">Cost center</Label><Input value={costCenter} onChange={(e) => setCostCenter(e.target.value)} /></div>
                  <div><Label className="text-xs">Department</Label><Input value={department} onChange={(e) => setDepartment(e.target.value)} /></div>
                  <div><Label className="text-xs">Employee</Label><Input value={employeeName} onChange={(e) => setEmployeeName(e.target.value)} placeholder="Traveling employee" /></div>
                </div>
              </div>
            )}
            <div className="grid grid-cols-2 gap-3">
              <div><Label className="text-xs">Name</Label><Input value={billToName} onChange={(e) => setBillToName(e.target.value)} required /></div>
              <div><Label className="text-xs">GSTIN (optional)</Label><Input value={billToGstin} onChange={(e) => setBillToGstin(e.target.value.toUpperCase())} maxLength={15} /></div>
            </div>
            <div><Label className="text-xs">Address</Label><Textarea rows={2} value={billToAddress} onChange={(e) => setBillToAddress(e.target.value)} /></div>
            <div className="grid grid-cols-3 gap-3">
              <div><Label className="text-xs">Place of supply</Label><Input value={placeOfSupply} onChange={(e) => setPos(e.target.value)} placeholder="Karnataka" required /></div>
              <div><Label className="text-xs">POS state code</Label><Input value={posCode} onChange={(e) => setPosCode(e.target.value)} placeholder="29" maxLength={3} required /></div>
              <div className="flex items-end text-xs text-muted-foreground">
                {posCode && settings?.state_code ? (isInter ? "Inter-state (IGST)" : "Intra-state (CGST+SGST)") : "Set POS code"}
              </div>
            </div>
          </div>


          <div className="rounded-lg border">
            <div className="flex items-center justify-between p-3 border-b">
              <span className="font-medium">Line items</span>
              <Button type="button" size="sm" variant="secondary" onClick={addLine}><Plus className="mr-1 h-4 w-4" /> Add line</Button>
            </div>
            {lines.length === 0 && <div className="p-6 text-center text-sm text-muted-foreground">Add a line to bill for room, F&B, spa, etc.</div>}
            {lines.map((l, i) => (
              <div key={i} className="grid grid-cols-12 gap-2 p-3 border-b items-end">
                <div className="col-span-3">
                  <Label className="text-xs">Service</Label>
                  <Select value={l.service_id ?? undefined} onValueChange={(v) => pickService(i, v)}>
                    <SelectTrigger><SelectValue placeholder="From catalog" /></SelectTrigger>
                    <SelectContent>{(services ?? []).map((s: any) => (
                      <SelectItem key={s.id} value={s.id}>{s.name}</SelectItem>
                    ))}</SelectContent>
                  </Select>
                </div>
                <div className="col-span-3"><Label className="text-xs">Description</Label><Input value={l.description} onChange={(e) => updLine(i, { description: e.target.value })} required /></div>
                <div className="col-span-1"><Label className="text-xs">HSN</Label><Input value={l.hsn_sac} onChange={(e) => updLine(i, { hsn_sac: e.target.value })} /></div>
                <div className="col-span-1"><Label className="text-xs">Qty</Label><Input type="number" step="0.01" value={l.quantity} onChange={(e) => updLine(i, { quantity: Number(e.target.value) })} /></div>
                <div className="col-span-1"><Label className="text-xs">Price</Label><Input type="number" step="0.01" value={l.unit_price} onChange={(e) => updLine(i, { unit_price: Number(e.target.value) })} /></div>
                <div className="col-span-1"><Label className="text-xs">Disc</Label><Input type="number" step="0.01" value={l.discount} onChange={(e) => updLine(i, { discount: Number(e.target.value) })} /></div>
                <div className="col-span-1"><Label className="text-xs">GST%</Label><Input type="number" step="0.01" value={l.rate} onChange={(e) => updLine(i, { rate: Number(e.target.value) })} /></div>
                <div className="col-span-1 flex justify-end">
                  <Button type="button" variant="ghost" size="icon" onClick={() => rmLine(i)}><Trash2 className="h-4 w-4" /></Button>
                </div>
              </div>
            ))}
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div><Label className="text-xs">Service charge</Label><Input type="number" step="0.01" value={serviceCharge} onChange={(e) => setSC(Number(e.target.value))} /></div>
            <div><Label className="text-xs">Invoice discount</Label><Input type="number" step="0.01" value={discount} onChange={(e) => setDiscount(Number(e.target.value))} /></div>
          </div>
          <div><Label className="text-xs">Notes</Label><Textarea rows={2} value={notes} onChange={(e) => setNotes(e.target.value)} /></div>

          <div className="rounded-lg border bg-muted/30 p-4 space-y-1 text-sm">
            <div className="flex justify-between"><span>Taxable</span><span className="tabular-nums">{inr(totals.taxable)}</span></div>
            <div className="flex justify-between"><span>Total GST</span><span className="tabular-nums">{inr(totals.tax)}</span></div>
            <div className="flex justify-between font-semibold text-base pt-1 border-t"><span>Grand total</span><span className="tabular-nums">{inr(totals.grand)}</span></div>
          </div>

          <DialogFooter>
            <Button type="submit" disabled={mut.isPending}>{mut.isPending ? "Creating…" : "Create invoice"}</Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
