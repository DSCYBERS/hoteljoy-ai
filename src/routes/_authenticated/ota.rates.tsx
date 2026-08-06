import { createFileRoute } from "@tanstack/react-router";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { listOtaRateRules, upsertOtaRateRule, deleteOtaRateRule, previewOtaRates, publishOtaRates } from "@/lib/ota.functions";
import { PageHeader } from "@/components/page-header";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Switch } from "@/components/ui/switch";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { RULE_KIND_LABEL, inr } from "@/lib/ota/catalog";
import { cn } from "@/lib/utils";
import { useState } from "react";
import { toast } from "sonner";
import { Plus, Send, Trash2, Loader2, Ban } from "lucide-react";

export const Route = createFileRoute("/_authenticated/ota/rates")({
  head: () => ({
    meta: [
      { title: "Rate Management & Pricing Rules — AI Hotel OS" },
      { name: "description", content: "Seasonal, weekend, event and promotional pricing rules with a change preview before publishing to channels." },
      { property: "og:title", content: "Rate Management & Pricing Rules — AI Hotel OS" },
      { property: "og:description", content: "Rule-based channel pricing with diff preview and one-click publish." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: RatesPage,
});

const KINDS = Object.keys(RULE_KIND_LABEL);
const DOW = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

const EMPTY = {
  name: "", kind: "seasonal", room_type_id: "", connection_id: "",
  start_date: "", end_date: "", days_of_week: [] as number[],
  adjustment_type: "percent", adjustment_value: 10, fixed_price: "",
  min_stay: "", max_stay: "", min_advance_days: "", max_advance_days: "",
  stop_sell: false, priority: 100, active: true,
};

function RatesPage() {
  const load = useServerFn(listOtaRateRules);
  const upsert = useServerFn(upsertOtaRateRule);
  const del = useServerFn(deleteOtaRateRule);
  const preview = useServerFn(previewOtaRates);
  const publish = useServerFn(publishOtaRates);
  const qc = useQueryClient();

  const [days, setDays] = useState(14);
  const [channel, setChannel] = useState("all");
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState<any>(EMPTY);

  const rules = useQuery({ queryKey: ["ota-rate-rules"], queryFn: () => load() });
  const diff = useQuery({
    queryKey: ["ota-rate-preview", days, channel],
    queryFn: () => preview({ data: { days, connection_id: channel === "all" ? null : channel } }),
  });

  function refresh() {
    qc.invalidateQueries({ queryKey: ["ota-rate-rules"] });
    qc.invalidateQueries({ queryKey: ["ota-rate-preview"] });
  }

  const saveMut = useMutation({
    mutationFn: (d: any) => upsert({ data: d }),
    onSuccess: () => { toast.success("Rule saved"); setOpen(false); setForm(EMPTY); refresh(); },
    onError: (e: any) => toast.error(e.message),
  });
  const delMut = useMutation({
    mutationFn: (id: string) => del({ data: { id } }),
    onSuccess: () => { toast.success("Rule deleted"); refresh(); },
    onError: (e: any) => toast.error(e.message),
  });
  const pubMut = useMutation({
    mutationFn: () => publish({}),
    onSuccess: (r: any) => { toast.success(`Queued for ${r.queued} channel(s)`); refresh(); },
    onError: (e: any) => toast.error(e.message),
  });

  const d: any = rules.data;

  function submit() {
    const num = (v: any) => (v === "" || v === null ? null : Number(v));
    saveMut.mutate({
      id: form.id, name: form.name.trim(), kind: form.kind,
      room_type_id: form.room_type_id || null, connection_id: form.connection_id || null,
      start_date: form.start_date || null, end_date: form.end_date || null,
      days_of_week: form.days_of_week, adjustment_type: form.adjustment_type,
      adjustment_value: Number(form.adjustment_value), fixed_price: num(form.fixed_price),
      min_stay: num(form.min_stay), max_stay: num(form.max_stay),
      min_advance_days: num(form.min_advance_days), max_advance_days: num(form.max_advance_days),
      stop_sell: form.stop_sell, priority: Number(form.priority), active: form.active,
    });
  }

  const rows = (diff.data ?? []) as any[];
  const changed = rows.filter((r) => r.delta !== 0 || r.stop_sell);

  return (
    <div>
      <PageHeader title="Rate Management" description="Pricing rules per room type and channel, with a diff preview before anything is published." />

      <Tabs defaultValue="rules">
        <TabsList>
          <TabsTrigger value="rules">Pricing rules</TabsTrigger>
          <TabsTrigger value="preview">Change preview & publish</TabsTrigger>
        </TabsList>

        <TabsContent value="rules" className="mt-4 space-y-4">
          <Dialog open={open} onOpenChange={(o) => { setOpen(o); if (!o) setForm(EMPTY); }}>
            <DialogTrigger asChild><Button><Plus className="mr-2 h-4 w-4" /> New rule</Button></DialogTrigger>
            <DialogContent className="max-w-2xl">
              <DialogHeader><DialogTitle>{form.id ? "Edit rule" : "New pricing rule"}</DialogTitle></DialogHeader>
              <div className="grid max-h-[65vh] gap-3 overflow-y-auto sm:grid-cols-2">
                <div><Label>Name</Label><Input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} /></div>
                <div>
                  <Label>Kind</Label>
                  <Select value={form.kind} onValueChange={(v) => setForm({ ...form, kind: v })}>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>{KINDS.map((k) => <SelectItem key={k} value={k}>{RULE_KIND_LABEL[k]}</SelectItem>)}</SelectContent>
                  </Select>
                </div>
                <div>
                  <Label>Room type</Label>
                  <Select value={form.room_type_id || "all"} onValueChange={(v) => setForm({ ...form, room_type_id: v === "all" ? "" : v })}>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">All room types</SelectItem>
                      {(d?.roomTypes ?? []).map((t: any) => <SelectItem key={t.id} value={t.id}>{t.name}</SelectItem>)}
                    </SelectContent>
                  </Select>
                </div>
                <div>
                  <Label>Channel</Label>
                  <Select value={form.connection_id || "all"} onValueChange={(v) => setForm({ ...form, connection_id: v === "all" ? "" : v })}>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">All channels</SelectItem>
                      {(d?.connections ?? []).map((c: any) => <SelectItem key={c.id} value={c.id}>{c.label}</SelectItem>)}
                    </SelectContent>
                  </Select>
                </div>
                <div><Label>Start date</Label><Input type="date" value={form.start_date} onChange={(e) => setForm({ ...form, start_date: e.target.value })} /></div>
                <div><Label>End date</Label><Input type="date" value={form.end_date} onChange={(e) => setForm({ ...form, end_date: e.target.value })} /></div>
                <div className="sm:col-span-2">
                  <Label>Days of week (empty = all)</Label>
                  <div className="mt-1 flex flex-wrap gap-1">
                    {DOW.map((lbl, i) => {
                      const on = form.days_of_week.includes(i);
                      return (
                        <button key={i} type="button"
                          onClick={() => setForm({ ...form, days_of_week: on ? form.days_of_week.filter((x: number) => x !== i) : [...form.days_of_week, i] })}
                          className={cn("rounded-md border px-2.5 py-1 text-xs", on ? "border-primary bg-primary text-primary-foreground" : "bg-card")}>
                          {lbl}
                        </button>
                      );
                    })}
                  </div>
                </div>
                <div>
                  <Label>Adjustment</Label>
                  <Select value={form.adjustment_type} onValueChange={(v) => setForm({ ...form, adjustment_type: v })}>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent><SelectItem value="percent">Percent</SelectItem><SelectItem value="amount">Amount (₹)</SelectItem></SelectContent>
                  </Select>
                </div>
                <div><Label>Value</Label><Input type="number" value={form.adjustment_value} onChange={(e) => setForm({ ...form, adjustment_value: e.target.value })} /></div>
                <div><Label>Fixed price (overrides)</Label><Input type="number" value={form.fixed_price} onChange={(e) => setForm({ ...form, fixed_price: e.target.value })} /></div>
                <div><Label>Priority</Label><Input type="number" value={form.priority} onChange={(e) => setForm({ ...form, priority: e.target.value })} /></div>
                <div><Label>Min stay</Label><Input type="number" value={form.min_stay} onChange={(e) => setForm({ ...form, min_stay: e.target.value })} /></div>
                <div><Label>Max stay</Label><Input type="number" value={form.max_stay} onChange={(e) => setForm({ ...form, max_stay: e.target.value })} /></div>
                <div><Label>Min advance days</Label><Input type="number" value={form.min_advance_days} onChange={(e) => setForm({ ...form, min_advance_days: e.target.value })} /></div>
                <div><Label>Max advance days</Label><Input type="number" value={form.max_advance_days} onChange={(e) => setForm({ ...form, max_advance_days: e.target.value })} /></div>
                <div className="flex items-center justify-between rounded-lg border p-3"><span className="text-sm">Stop-sell</span><Switch checked={form.stop_sell} onCheckedChange={(v) => setForm({ ...form, stop_sell: v })} /></div>
                <div className="flex items-center justify-between rounded-lg border p-3"><span className="text-sm">Active</span><Switch checked={form.active} onCheckedChange={(v) => setForm({ ...form, active: v })} /></div>
              </div>
              <DialogFooter>
                <Button disabled={!form.name.trim() || saveMut.isPending} onClick={submit}>
                  {saveMut.isPending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />} Save rule
                </Button>
              </DialogFooter>
            </DialogContent>
          </Dialog>

          <div className="overflow-x-auto rounded-xl border bg-card">
            <Table>
              <TableHeader><TableRow>
                <TableHead>Rule</TableHead><TableHead>Scope</TableHead><TableHead>Window</TableHead>
                <TableHead className="text-right">Adjustment</TableHead><TableHead className="text-right">Priority</TableHead><TableHead></TableHead>
              </TableRow></TableHeader>
              <TableBody>
                {(d?.rules ?? []).map((r: any) => {
                  const t = (d?.roomTypes ?? []).find((x: any) => x.id === r.room_type_id);
                  const c = (d?.connections ?? []).find((x: any) => x.id === r.connection_id);
                  return (
                    <TableRow key={r.id} className={r.active ? "" : "opacity-50"}>
                      <TableCell>
                        <div className="font-medium">{r.name}</div>
                        <div className="text-xs text-muted-foreground">{RULE_KIND_LABEL[r.kind] ?? r.kind}{r.stop_sell ? " · stop-sell" : ""}</div>
                      </TableCell>
                      <TableCell className="text-sm">{t?.name ?? "All rooms"} · {c?.label ?? "All channels"}</TableCell>
                      <TableCell className="text-xs">
                        {r.start_date ?? "—"} → {r.end_date ?? "—"}
                        {(r.days_of_week ?? []).length > 0 && <div>{r.days_of_week.map((i: number) => DOW[i]).join(", ")}</div>}
                      </TableCell>
                      <TableCell className="text-right text-sm">
                        {r.fixed_price ? inr(r.fixed_price) : r.adjustment_type === "percent" ? `${Number(r.adjustment_value)}%` : inr(r.adjustment_value)}
                      </TableCell>
                      <TableCell className="text-right text-sm">{r.priority}</TableCell>
                      <TableCell className="text-right">
                        <Button size="sm" variant="ghost" onClick={() => { setForm({ ...EMPTY, ...r, room_type_id: r.room_type_id ?? "", connection_id: r.connection_id ?? "", start_date: r.start_date ?? "", end_date: r.end_date ?? "", fixed_price: r.fixed_price ?? "", min_stay: r.min_stay ?? "", max_stay: r.max_stay ?? "", min_advance_days: r.min_advance_days ?? "", max_advance_days: r.max_advance_days ?? "", days_of_week: r.days_of_week ?? [] }); setOpen(true); }}>Edit</Button>
                        <Button size="sm" variant="ghost" className="text-destructive" onClick={() => { if (confirm(`Delete "${r.name}"?`)) delMut.mutate(r.id); }}><Trash2 className="h-3.5 w-3.5" /></Button>
                      </TableCell>
                    </TableRow>
                  );
                })}
                {(d?.rules ?? []).length === 0 && <TableRow><TableCell colSpan={6} className="py-8 text-center text-sm text-muted-foreground">No pricing rules yet.</TableCell></TableRow>}
              </TableBody>
            </Table>
          </div>
        </TabsContent>

        <TabsContent value="preview" className="mt-4 space-y-4">
          <div className="flex flex-wrap items-end gap-3">
            <div>
              <Label className="text-xs">Channel</Label>
              <Select value={channel} onValueChange={setChannel}>
                <SelectTrigger className="w-[240px]"><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All channels (property level)</SelectItem>
                  {(d?.connections ?? []).map((c: any) => <SelectItem key={c.id} value={c.id}>{c.label}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label className="text-xs">Horizon</Label>
              <Select value={String(days)} onValueChange={(v) => setDays(Number(v))}>
                <SelectTrigger className="w-[140px]"><SelectValue /></SelectTrigger>
                <SelectContent>{[7, 14, 30, 45, 60].map((n) => <SelectItem key={n} value={String(n)}>{n} days</SelectItem>)}</SelectContent>
              </Select>
            </div>
            <div className="ml-auto flex items-center gap-3">
              <span className="text-xs text-muted-foreground">{changed.length} of {rows.length} dates change</span>
              <Button disabled={pubMut.isPending} onClick={() => pubMut.mutate()}>
                {pubMut.isPending ? <Loader2 className="mr-1.5 h-4 w-4 animate-spin" /> : <Send className="mr-1.5 h-4 w-4" />} Publish rates
              </Button>
            </div>
          </div>

          <div className="overflow-x-auto rounded-xl border bg-card">
            <Table>
              <TableHeader><TableRow>
                <TableHead>Date</TableHead><TableHead>Room type</TableHead>
                <TableHead className="text-right">Current</TableHead><TableHead className="text-right">Proposed</TableHead>
                <TableHead className="text-right">Delta</TableHead><TableHead>Restrictions</TableHead><TableHead className="text-right">Rules</TableHead>
              </TableRow></TableHeader>
              <TableBody>
                {rows.map((r) => (
                  <TableRow key={`${r.room_type_id}-${r.for_date}`} className={r.delta !== 0 ? "" : "opacity-60"}>
                    <TableCell className="text-xs">{r.for_date}</TableCell>
                    <TableCell className="text-sm">{r.room_type}</TableCell>
                    <TableCell className="text-right text-sm">{inr(r.base)}</TableCell>
                    <TableCell className="text-right text-sm font-medium">{inr(r.price)}</TableCell>
                    <TableCell className={cn("text-right text-sm", r.delta > 0 ? "text-emerald-600" : r.delta < 0 ? "text-destructive" : "text-muted-foreground")}>
                      {r.delta === 0 ? "—" : (r.delta > 0 ? "+" : "") + inr(r.delta)}
                    </TableCell>
                    <TableCell className="text-xs">
                      {r.stop_sell && <Badge variant="secondary" className="bg-destructive/15 text-destructive"><Ban className="mr-1 h-3 w-3" /> stop-sell</Badge>}
                      {r.min_stay ? ` min ${r.min_stay}n` : ""}{r.max_stay ? ` max ${r.max_stay}n` : ""}
                    </TableCell>
                    <TableCell className="text-right text-xs text-muted-foreground">{r.rules_applied}</TableCell>
                  </TableRow>
                ))}
                {rows.length === 0 && <TableRow><TableCell colSpan={7} className="py-8 text-center text-sm text-muted-foreground">Nothing to preview — add room types and rules first.</TableCell></TableRow>}
              </TableBody>
            </Table>
          </div>
        </TabsContent>
      </Tabs>
    </div>
  );
}
