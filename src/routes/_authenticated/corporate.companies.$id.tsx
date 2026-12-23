import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { getCompany, upsertCompany, upsertContact, deleteContact, generateStatement, getStatement, logStatementExport } from "@/lib/corporate.functions";
import { PageHeader } from "@/components/page-header";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Badge } from "@/components/ui/badge";
import { CompanyDialog } from "./corporate.companies";
import { useState } from "react";
import { toast } from "sonner";
import { Plus, ArrowLeft, FileText, Trash2 } from "lucide-react";

export const Route = createFileRoute("/_authenticated/corporate/companies/$id")({
  component: CompanyDetailPage,
});

function inr(n: number) { return "₹" + Number(n).toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 }); }

function CompanyDetailPage() {
  const { id } = Route.useParams();
  const get = useServerFn(getCompany);
  const save = useServerFn(upsertCompany);
  const saveContact = useServerFn(upsertContact);
  const delContact = useServerFn(deleteContact);
  const genStmt = useServerFn(generateStatement);
  const loadStmt = useServerFn(getStatement);
  const logStmt = useServerFn(logStatementExport);

  const qc = useQueryClient();

  const { data } = useQuery({ queryKey: ["company", id], queryFn: () => get({ data: { id } }) });

  const upd = useMutation({
    mutationFn: (d: any) => save({ data: d }),
    onSuccess: () => { toast.success("Saved"); qc.invalidateQueries({ queryKey: ["company", id] }); },
    onError: (e: any) => toast.error(e.message),
  });
  const contactMut = useMutation({
    mutationFn: (d: any) => saveContact({ data: d }),
    onSuccess: () => { toast.success("Contact saved"); qc.invalidateQueries({ queryKey: ["company", id] }); },
    onError: (e: any) => toast.error(e.message),
  });
  const delMut = useMutation({
    mutationFn: (cid: string) => delContact({ data: { id: cid } }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["company", id] }),
  });
  const stmtMut = useMutation({
    mutationFn: (p: { period_start: string; period_end: string }) => genStmt({ data: { company_id: id, ...p } }),
    onSuccess: () => { toast.success("Statement generated"); qc.invalidateQueries({ queryKey: ["company", id] }); },
    onError: (e: any) => toast.error(e.message),
  });

  if (!data) return <div className="text-muted-foreground">Loading…</div>;
  const c = data.company;
  if (!c) return <div className="text-muted-foreground">Company not found.</div>;
  const utilPct = c.credit_limit > 0 ? Math.min(100, (data.outstanding / Number(c.credit_limit)) * 100) : 0;

  return (
    <div>
      <Link to="/corporate/companies" className="mb-2 inline-flex items-center text-sm text-muted-foreground hover:text-foreground"><ArrowLeft className="mr-1 h-4 w-4" /> All companies</Link>
      <PageHeader title={c.name} description={c.gstin ? `GSTIN: ${c.gstin}` : "No GSTIN on file"} actions={<CompanyDialog company={c} onSave={(d) => upd.mutate({ ...d, id: c.id })} loading={upd.isPending} trigger={<Button variant="outline">Edit</Button>} />} />

      <div className="grid gap-4 md:grid-cols-4 mb-6">
        <Kpi label="Total billed" value={inr(data.total_billed)} />
        <Kpi label="Outstanding" value={inr(data.outstanding)} accent={data.outstanding > 0 ? "warn" : undefined} />
        <Kpi label="Credit limit" value={inr(Number(c.credit_limit))} />
        <Kpi label="Credit utilization" value={`${utilPct.toFixed(0)}%`} accent={utilPct >= 90 ? "danger" : utilPct >= 70 ? "warn" : undefined} />
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <section className="rounded-xl border bg-card p-6">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="font-display text-lg font-semibold">Contacts</h2>
            <ContactDialog companyId={id} onSave={(d) => contactMut.mutate(d)} loading={contactMut.isPending} />
          </div>
          <div className="rounded-lg border overflow-x-auto">
            <Table>
              <TableHeader><TableRow><TableHead>Name</TableHead><TableHead>Dept</TableHead><TableHead>Email</TableHead><TableHead></TableHead></TableRow></TableHeader>
              <TableBody>
                {data.contacts.map((c: any) => (
                  <TableRow key={c.id}>
                    <TableCell>
                      <div className="font-medium">{c.full_name}</div>
                      <div className="text-xs text-muted-foreground">{c.designation} {c.employee_id ? "· " + c.employee_id : ""}</div>
                    </TableCell>
                    <TableCell>{c.department ?? "—"}<div className="text-xs text-muted-foreground">{c.cost_center}</div></TableCell>
                    <TableCell><div>{c.email}</div><div className="text-xs text-muted-foreground">{c.phone}</div></TableCell>
                    <TableCell className="text-right">
                      <ContactDialog companyId={id} contact={c} onSave={(d) => contactMut.mutate({ ...d, id: c.id })} loading={contactMut.isPending} trigger={<Button variant="ghost" size="sm">Edit</Button>} />
                      <Button variant="ghost" size="sm" onClick={() => delMut.mutate(c.id)}><Trash2 className="h-4 w-4" /></Button>
                    </TableCell>
                  </TableRow>
                ))}
                {data.contacts.length === 0 && <TableRow><TableCell colSpan={4} className="text-center text-muted-foreground py-6">No contacts.</TableCell></TableRow>}
              </TableBody>
            </Table>
          </div>
        </section>

        <section className="rounded-xl border bg-card p-6">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="font-display text-lg font-semibold">Monthly statements</h2>
            <StatementDialog onGenerate={(p) => stmtMut.mutate(p)} loading={stmtMut.isPending} />
          </div>
          <div className="rounded-lg border overflow-x-auto">
            <Table>
              <TableHeader><TableRow><TableHead>Period</TableHead><TableHead className="text-right">Invoices</TableHead><TableHead className="text-right">Total</TableHead><TableHead className="text-right">Outstanding</TableHead><TableHead></TableHead></TableRow></TableHeader>
              <TableBody>
                {data.statements.map((s: any) => (
                  <TableRow key={s.id}>
                    <TableCell>{s.period_start} → {s.period_end}</TableCell>
                    <TableCell className="text-right">{s.invoice_count}</TableCell>
                    <TableCell className="text-right font-medium">{inr(s.total)}</TableCell>
                    <TableCell className="text-right">{inr(s.outstanding)}</TableCell>
                    <TableCell className="text-right">
                      <Button variant="ghost" size="sm" onClick={async () => {
                        try {
                          const full = await loadStmt({ data: { id: s.id } });
                          const { renderStatementPdf } = await import("@/lib/statement-pdf");
                          const blob = await renderStatementPdf(full.statement, full.invoices, full.settings);
                          const a = document.createElement("a");
                          a.href = URL.createObjectURL(blob);
                          a.download = `statement-${c.name.replace(/\s+/g, "_")}-${s.period_start}.pdf`;
                          a.click(); URL.revokeObjectURL(a.href);
                          await logStmt({ data: { id: s.id, format: "pdf" } });
                        } catch (e: any) { toast.error(e?.message ?? "Export failed"); }
                      }}><FileText className="h-4 w-4" /></Button>
                      <Button variant="ghost" size="sm" onClick={async () => {
                        try {
                          const full = await loadStmt({ data: { id: s.id } });
                          const rows = full.invoices.map((i: any) => ({
                            invoice: i.invoice_number, date: String(i.issued_at).slice(0, 10),
                            po: i.po_number ?? "", cost_center: i.cost_center ?? "", department: i.department ?? "",
                            taxable: i.taxable_amount, cgst: i.cgst, sgst: i.sgst, igst: i.igst, total: i.total, status: i.status,
                          }));
                          const keys = rows.length ? Object.keys(rows[0]) : [];
                          const esc = (v: any) => `"${String(v ?? "").replace(/"/g, '""')}"`;
                          const body = [keys.join(","), ...rows.map((r: any) => keys.map(k => esc(r[k])).join(","))].join("\n");
                          const a = document.createElement("a");
                          a.href = URL.createObjectURL(new Blob([body], { type: "text/csv" }));
                          a.download = `statement-${c.name.replace(/\s+/g, "_")}-${s.period_start}.csv`;
                          a.click(); URL.revokeObjectURL(a.href);
                          await logStmt({ data: { id: s.id, format: "csv" } });
                        } catch (e: any) { toast.error(e?.message ?? "Export failed"); }
                      }}>CSV</Button>
                    </TableCell>
                  </TableRow>
                ))}

                {data.statements.length === 0 && <TableRow><TableCell colSpan={4} className="text-center text-muted-foreground py-6">No statements yet.</TableCell></TableRow>}
              </TableBody>
            </Table>
          </div>
        </section>
      </div>

      <section className="mt-6 rounded-xl border bg-card p-6">
        <h2 className="font-display text-lg font-semibold mb-4">Invoices</h2>
        <div className="rounded-lg border overflow-x-auto">
          <Table>
            <TableHeader><TableRow><TableHead>Number</TableHead><TableHead>Date</TableHead><TableHead>Status</TableHead><TableHead className="text-right">Total</TableHead><TableHead></TableHead></TableRow></TableHeader>
            <TableBody>
              {data.invoices.map((i: any) => (
                <TableRow key={i.id}>
                  <TableCell className="font-mono text-xs">{i.invoice_number}</TableCell>
                  <TableCell>{new Date(i.issued_at).toLocaleDateString("en-IN")}</TableCell>
                  <TableCell><Badge variant={i.status === "paid" ? "default" : i.status === "void" ? "secondary" : "outline"}>{i.status}</Badge></TableCell>
                  <TableCell className="text-right font-medium">{inr(i.total)}</TableCell>
                  <TableCell className="text-right"><Link to="/billing/invoices/$id" params={{ id: i.id }}><Button variant="ghost" size="sm"><FileText className="h-4 w-4" /></Button></Link></TableCell>
                </TableRow>
              ))}
              {data.invoices.length === 0 && <TableRow><TableCell colSpan={5} className="text-center text-muted-foreground py-6">No invoices.</TableCell></TableRow>}
            </TableBody>
          </Table>
        </div>
      </section>
    </div>
  );
}

function Kpi({ label, value, accent }: { label: string; value: string; accent?: "warn" | "danger" }) {
  return (
    <div className="rounded-xl border bg-card p-4">
      <div className="text-xs uppercase tracking-wider text-muted-foreground">{label}</div>
      <div className={`mt-1 font-display text-2xl font-semibold ${accent === "danger" ? "text-destructive" : accent === "warn" ? "text-amber-500" : ""}`}>{value}</div>
    </div>
  );
}

function ContactDialog({ companyId, contact, onSave, loading, trigger }: { companyId: string; contact?: any; onSave: (d: any) => void; loading: boolean; trigger?: React.ReactNode }) {
  const [open, setOpen] = useState(false);
  const [f, setF] = useState<any>(contact ?? { company_id: companyId, active: true });
  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>{trigger ?? <Button size="sm"><Plus className="mr-1 h-4 w-4" /> Contact</Button>}</DialogTrigger>
      <DialogContent>
        <DialogHeader><DialogTitle>{contact ? "Edit contact" : "New contact"}</DialogTitle></DialogHeader>
        <form onSubmit={(e) => { e.preventDefault(); onSave({ ...f, company_id: companyId }); setOpen(false); }} className="space-y-3">
          <div className="grid grid-cols-2 gap-3">
            <div><Label className="text-xs">Full name</Label><Input value={f.full_name ?? ""} onChange={(e) => setF({...f, full_name: e.target.value})} required /></div>
            <div><Label className="text-xs">Employee ID</Label><Input value={f.employee_id ?? ""} onChange={(e) => setF({...f, employee_id: e.target.value})} /></div>
            <div><Label className="text-xs">Email</Label><Input type="email" value={f.email ?? ""} onChange={(e) => setF({...f, email: e.target.value})} /></div>
            <div><Label className="text-xs">Phone</Label><Input value={f.phone ?? ""} onChange={(e) => setF({...f, phone: e.target.value})} /></div>
            <div><Label className="text-xs">Department</Label><Input value={f.department ?? ""} onChange={(e) => setF({...f, department: e.target.value})} /></div>
            <div><Label className="text-xs">Cost center</Label><Input value={f.cost_center ?? ""} onChange={(e) => setF({...f, cost_center: e.target.value})} /></div>
            <div className="col-span-2"><Label className="text-xs">Designation</Label><Input value={f.designation ?? ""} onChange={(e) => setF({...f, designation: e.target.value})} /></div>
          </div>
          <DialogFooter><Button type="submit" disabled={loading}>{loading ? "Saving…" : "Save"}</Button></DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

function StatementDialog({ onGenerate, loading }: { onGenerate: (p: { period_start: string; period_end: string }) => void; loading: boolean }) {
  const [open, setOpen] = useState(false);
  const now = new Date();
  const monthStart = new Date(now.getFullYear(), now.getMonth(), 1).toISOString().slice(0, 10);
  const monthEnd = new Date(now.getFullYear(), now.getMonth() + 1, 0).toISOString().slice(0, 10);
  const [from, setFrom] = useState(monthStart);
  const [to, setTo] = useState(monthEnd);
  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild><Button size="sm" variant="outline"><FileText className="mr-1 h-4 w-4" /> Generate</Button></DialogTrigger>
      <DialogContent>
        <DialogHeader><DialogTitle>Generate statement</DialogTitle></DialogHeader>
        <form onSubmit={(e) => { e.preventDefault(); onGenerate({ period_start: from, period_end: to }); setOpen(false); }} className="space-y-3">
          <div className="grid grid-cols-2 gap-3">
            <div><Label className="text-xs">From</Label><Input type="date" value={from} onChange={(e) => setFrom(e.target.value)} required /></div>
            <div><Label className="text-xs">To</Label><Input type="date" value={to} onChange={(e) => setTo(e.target.value)} required /></div>
          </div>
          <DialogFooter><Button type="submit" disabled={loading}>{loading ? "Generating…" : "Generate"}</Button></DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
