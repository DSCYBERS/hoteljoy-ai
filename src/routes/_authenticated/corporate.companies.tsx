import { createFileRoute, Link, Outlet, useRouterState } from "@tanstack/react-router";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { listCompanies, upsertCompany } from "@/lib/corporate.functions";
import { PageHeader } from "@/components/page-header";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Badge } from "@/components/ui/badge";
import { useState } from "react";
import { toast } from "sonner";
import { Plus, Search, Building } from "lucide-react";

export const Route = createFileRoute("/_authenticated/corporate/companies")({
  component: CompaniesRouteShell,
});

function CompaniesRouteShell() {
  const pathname = useRouterState({ select: (s) => s.location.pathname }).replace(/\/+$/, "") || "/";
  if (pathname !== "/corporate/companies") return <Outlet />;
  return <CompaniesPage />;
}

function inr(n: number) { return "₹" + Number(n).toLocaleString("en-IN"); }

function CompaniesPage() {
  const list = useServerFn(listCompanies);
  const save = useServerFn(upsertCompany);
  const qc = useQueryClient();
  const [q, setQ] = useState("");
  const { data } = useQuery({ queryKey: ["companies", q], queryFn: () => list({ data: { q: q || undefined } }) });
  const mut = useMutation({
    mutationFn: (d: any) => save({ data: d }),
    onSuccess: () => { toast.success("Company saved"); qc.invalidateQueries({ queryKey: ["companies"] }); },
    onError: (e: any) => toast.error(e.message),
  });

  return (
    <div>
      <PageHeader title="Corporate Accounts" description="Companies, credit limits and billing." />
      <div className="mb-4 flex flex-wrap items-center gap-3">
        <div className="relative flex-1 min-w-[240px]">
          <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-muted-foreground" />
          <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search by name, GSTIN, email…" className="pl-9" />
        </div>
        <CompanyDialog onSave={(d) => mut.mutate(d)} loading={mut.isPending} />
      </div>

      <div className="rounded-xl border bg-card overflow-x-auto">
        <Table>
          <TableHeader><TableRow>
            <TableHead>Company</TableHead><TableHead>GSTIN</TableHead><TableHead>Contact</TableHead>
            <TableHead className="text-right">Credit limit</TableHead><TableHead className="text-right">Terms</TableHead>
            <TableHead></TableHead>
          </TableRow></TableHeader>
          <TableBody>
            {(data ?? []).map((c: any) => (
              <TableRow key={c.id}>
                <TableCell>
                  <div className="flex items-center gap-2">
                    <div className="grid h-8 w-8 place-items-center rounded-md bg-muted"><Building className="h-4 w-4" /></div>
                    <div>
                      <Link to="/corporate/companies/$id" params={{ id: c.id }} className="font-medium hover:underline">{c.name}</Link>
                      <div className="text-xs text-muted-foreground">{c.city ? c.city + (c.state ? ", " + c.state : "") : ""}</div>
                    </div>
                  </div>
                </TableCell>
                <TableCell className="font-mono text-xs">{c.gstin ?? "—"}</TableCell>
                <TableCell><div>{c.contact_name ?? "—"}</div><div className="text-xs text-muted-foreground">{c.email}</div></TableCell>
                <TableCell className="text-right">{inr(Number(c.credit_limit))}</TableCell>
                <TableCell className="text-right"><Badge variant="secondary">{c.payment_terms_days}d</Badge></TableCell>
                <TableCell className="text-right"><Link to="/corporate/companies/$id" params={{ id: c.id }}><Button variant="ghost" size="sm">Open</Button></Link></TableCell>
              </TableRow>
            ))}
            {(data ?? []).length === 0 && (
              <TableRow><TableCell colSpan={6} className="text-center text-muted-foreground py-10">No companies yet. Add your first corporate client.</TableCell></TableRow>
            )}
          </TableBody>
        </Table>
      </div>
    </div>
  );
}

function F({ l, children }: { l: string; children: React.ReactNode }) {
  return <div><Label className="text-xs">{l}</Label>{children}</div>;
}

export function CompanyDialog({ company, onSave, loading, trigger }: { company?: any; onSave: (d: any) => void; loading: boolean; trigger?: React.ReactNode }) {
  const [open, setOpen] = useState(false);
  const [f, setF] = useState<any>(company ?? { payment_terms_days: 30, credit_limit: 0, active: true });
  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>{trigger ?? <Button><Plus className="mr-1 h-4 w-4" /> New company</Button>}</DialogTrigger>
      <DialogContent className="max-w-2xl">
        <DialogHeader><DialogTitle>{company ? "Edit company" : "New company"}</DialogTitle></DialogHeader>
        <form onSubmit={(e) => { e.preventDefault(); onSave(f); setOpen(false); }} className="space-y-3 max-h-[70vh] overflow-y-auto">
          <div className="grid grid-cols-2 gap-3">
            <F l="Name"><Input value={f.name ?? ""} onChange={(e) => setF({...f, name: e.target.value})} required maxLength={200} /></F>
            <F l="GSTIN"><Input value={f.gstin ?? ""} onChange={(e) => setF({...f, gstin: e.target.value.toUpperCase()})} maxLength={15} /></F>
            <F l="PAN"><Input value={f.pan ?? ""} onChange={(e) => setF({...f, pan: e.target.value.toUpperCase()})} maxLength={10} /></F>
            <F l="Contact person"><Input value={f.contact_name ?? ""} onChange={(e) => setF({...f, contact_name: e.target.value})} /></F>
            <F l="Email"><Input type="email" value={f.email ?? ""} onChange={(e) => setF({...f, email: e.target.value})} /></F>
            <F l="Phone"><Input value={f.phone ?? ""} onChange={(e) => setF({...f, phone: e.target.value})} /></F>
          </div>
          <F l="Address"><Textarea rows={2} value={f.address ?? ""} onChange={(e) => setF({...f, address: e.target.value})} /></F>
          <F l="Billing address (if different)"><Textarea rows={2} value={f.billing_address ?? ""} onChange={(e) => setF({...f, billing_address: e.target.value})} /></F>
          <div className="grid grid-cols-4 gap-3">
            <F l="City"><Input value={f.city ?? ""} onChange={(e) => setF({...f, city: e.target.value})} /></F>
            <F l="State"><Input value={f.state ?? ""} onChange={(e) => setF({...f, state: e.target.value})} /></F>
            <F l="State code"><Input value={f.state_code ?? ""} onChange={(e) => setF({...f, state_code: e.target.value})} maxLength={3} /></F>
            <F l="Pincode"><Input value={f.pincode ?? ""} onChange={(e) => setF({...f, pincode: e.target.value})} maxLength={10} /></F>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <F l="Payment terms (days)"><Input type="number" min={0} value={f.payment_terms_days ?? 30} onChange={(e) => setF({...f, payment_terms_days: Number(e.target.value)})} /></F>
            <F l="Credit limit (₹)"><Input type="number" min={0} step="0.01" value={f.credit_limit ?? 0} onChange={(e) => setF({...f, credit_limit: Number(e.target.value)})} /></F>
          </div>
          <F l="Notes"><Textarea rows={2} value={f.notes ?? ""} onChange={(e) => setF({...f, notes: e.target.value})} /></F>
          <DialogFooter><Button type="submit" disabled={loading}>{loading ? "Saving…" : "Save"}</Button></DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
