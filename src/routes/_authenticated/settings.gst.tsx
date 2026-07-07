import { createFileRoute } from "@tanstack/react-router";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { getHotelSettings, updateHotelSettings, listServices, upsertService } from "@/lib/gst.functions";
import { PageHeader } from "@/components/page-header";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { Plus } from "lucide-react";

export const Route = createFileRoute("/_authenticated/settings/gst")({
  component: GstSettingsPage,
});

const CATS = ["room","restaurant","laundry","spa","banquet","conference","minibar","other"] as const;

function GstSettingsPage() {
  const getS = useServerFn(getHotelSettings);
  const saveS = useServerFn(updateHotelSettings);
  const getSvc = useServerFn(listServices);
  const saveSvc = useServerFn(upsertService);
  const qc = useQueryClient();

  const { data: settings } = useQuery({ queryKey: ["hotel_settings"], queryFn: () => getS() });
  const { data: services } = useQuery({ queryKey: ["services"], queryFn: () => getSvc() });

  const [form, setForm] = useState<any>({});
  useEffect(() => { if (settings) setForm(settings); }, [settings]);

  const mut = useMutation({
    mutationFn: (d: any) => saveS({ data: d }),
    onSuccess: () => { toast.success("Settings saved"); qc.invalidateQueries({ queryKey: ["hotel_settings"] }); },
    onError: (e: any) => toast.error(e.message),
  });
  const svcMut = useMutation({
    mutationFn: (d: any) => saveSvc({ data: d }),
    onSuccess: () => { toast.success("Service saved"); qc.invalidateQueries({ queryKey: ["services"] }); },
    onError: (e: any) => toast.error(e.message),
  });

  return (
    <div>
      <PageHeader title="GST & Billing Settings" description="Hotel GSTIN, invoice defaults and service catalog." />
      <div className="grid gap-6 lg:grid-cols-2">
        <section className="rounded-xl border bg-card p-6">
          <h2 className="font-display text-lg font-semibold mb-4">Hotel identity</h2>
          <form className="space-y-3" onSubmit={(e) => { e.preventDefault(); mut.mutate(form); }}>
            <div className="grid grid-cols-2 gap-3">
              <F l="Legal name"><Input value={form.legal_name ?? ""} onChange={(e) => setForm({...form, legal_name: e.target.value})} required maxLength={200} /></F>
              <F l="GSTIN"><Input value={form.gstin ?? ""} onChange={(e) => setForm({...form, gstin: e.target.value.toUpperCase()})} maxLength={15} placeholder="22AAAAA0000A1Z5" /></F>
              <F l="PAN"><Input value={form.pan ?? ""} onChange={(e) => setForm({...form, pan: e.target.value.toUpperCase()})} maxLength={10} /></F>
              <F l="SAC code"><Input value={form.sac_code ?? ""} onChange={(e) => setForm({...form, sac_code: e.target.value})} /></F>
            </div>
            <F l="Address"><Textarea value={form.address ?? ""} onChange={(e) => setForm({...form, address: e.target.value})} rows={2} /></F>
            <div className="grid grid-cols-3 gap-3">
              <F l="City"><Input value={form.city ?? ""} onChange={(e) => setForm({...form, city: e.target.value})} /></F>
              <F l="State"><Input value={form.state ?? ""} onChange={(e) => setForm({...form, state: e.target.value})} required /></F>
              <F l="State code"><Input value={form.state_code ?? ""} onChange={(e) => setForm({...form, state_code: e.target.value})} maxLength={3} required placeholder="29" /></F>
            </div>
            <div className="grid grid-cols-3 gap-3">
              <F l="Pincode"><Input value={form.pincode ?? ""} onChange={(e) => setForm({...form, pincode: e.target.value})} /></F>
              <F l="Phone"><Input value={form.phone ?? ""} onChange={(e) => setForm({...form, phone: e.target.value})} /></F>
              <F l="Email"><Input type="email" value={form.email ?? ""} onChange={(e) => setForm({...form, email: e.target.value})} /></F>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <F l="Invoice prefix"><Input value={form.invoice_prefix ?? ""} onChange={(e) => setForm({...form, invoice_prefix: e.target.value})} /></F>
              <F l="UPI ID (for QR)"><Input value={form.upi_id ?? ""} onChange={(e) => setForm({...form, upi_id: e.target.value})} placeholder="hotel@upi" /></F>
            </div>
            <F l="Invoice terms"><Textarea value={form.terms ?? ""} onChange={(e) => setForm({...form, terms: e.target.value})} rows={3} /></F>
            <Button type="submit" disabled={mut.isPending}>{mut.isPending ? "Saving…" : "Save settings"}</Button>
          </form>
        </section>

        <section className="rounded-xl border bg-card p-6">
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-display text-lg font-semibold">Service catalog</h2>
            <ServiceDialog onSave={(d) => svcMut.mutate(d)} loading={svcMut.isPending} />
          </div>
          <div className="rounded-lg border overflow-x-auto">
            <Table>
              <TableHeader><TableRow>
                <TableHead>Service</TableHead><TableHead>Category</TableHead><TableHead>SAC/HSN</TableHead>
                <TableHead className="text-right">GST%</TableHead><TableHead></TableHead>
              </TableRow></TableHeader>
              <TableBody>
                {(services ?? []).map((s: any) => (
                  <TableRow key={s.id}>
                    <TableCell className="font-medium">{s.name}</TableCell>
                    <TableCell className="capitalize text-muted-foreground">{s.category}</TableCell>
                    <TableCell>{s.sac_hsn}</TableCell>
                    <TableCell className="text-right">{Number(s.default_rate)}%</TableCell>
                    <TableCell className="text-right">
                      <ServiceDialog service={s} onSave={(d) => svcMut.mutate({ ...d, id: s.id })} loading={svcMut.isPending} trigger={<Button variant="ghost" size="sm">Edit</Button>} />
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        </section>
      </div>
    </div>
  );
}

function F({ l, children }: { l: string; children: React.ReactNode }) {
  return <div><Label className="text-xs">{l}</Label>{children}</div>;
}

function ServiceDialog({ service, onSave, loading, trigger }: { service?: any; onSave: (d: any) => void; loading: boolean; trigger?: React.ReactNode }) {
  const [open, setOpen] = useState(false);
  const [name, setName] = useState(service?.name ?? "");
  const [category, setCat] = useState<any>(service?.category ?? "other");
  const [sac_hsn, setSac] = useState(service?.sac_hsn ?? "996311");
  const [default_rate, setRate] = useState<number>(Number(service?.default_rate ?? 18));
  const [default_price, setPrice] = useState<number>(Number(service?.default_price ?? 0));
  const [active, setActive] = useState<boolean>(service?.active ?? true);
  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>{trigger ?? <Button size="sm"><Plus className="mr-1 h-4 w-4" /> Service</Button>}</DialogTrigger>
      <DialogContent>
        <DialogHeader><DialogTitle>{service ? "Edit service" : "New service"}</DialogTitle></DialogHeader>
        <form onSubmit={(e) => { e.preventDefault(); onSave({ name, category, sac_hsn, default_rate, default_price, active }); setOpen(false); }} className="space-y-3">
          <F l="Name"><Input value={name} onChange={(e) => setName(e.target.value)} required /></F>
          <div className="grid grid-cols-2 gap-3">
            <F l="Category">
              <Select value={category} onValueChange={setCat}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>{CATS.map(c => <SelectItem key={c} value={c} className="capitalize">{c}</SelectItem>)}</SelectContent>
              </Select>
            </F>
            <F l="SAC/HSN"><Input value={sac_hsn} onChange={(e) => setSac(e.target.value)} required /></F>
            <F l="Default GST %"><Input type="number" step="0.01" value={default_rate} onChange={(e) => setRate(Number(e.target.value))} /></F>
            <F l="Default price"><Input type="number" step="0.01" value={default_price} onChange={(e) => setPrice(Number(e.target.value))} /></F>
          </div>
          <DialogFooter><Button type="submit" disabled={loading}>{loading ? "Saving…" : "Save"}</Button></DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
