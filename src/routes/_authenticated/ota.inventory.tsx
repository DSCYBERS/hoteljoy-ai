import { createFileRoute } from "@tanstack/react-router";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { listOtaInventory, saveOtaInventory } from "@/lib/ota.functions";
import { PageHeader } from "@/components/page-header";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Switch } from "@/components/ui/switch";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { cn } from "@/lib/utils";
import { useMemo, useState } from "react";
import { toast } from "sonner";
import { Loader2, Send, Save, Undo2, Ban } from "lucide-react";

export const Route = createFileRoute("/_authenticated/ota/inventory")({
  head: () => ({
    meta: [
      { title: "Channel Inventory & Availability — AI Hotel OS" },
      { name: "description", content: "Manage availability, blocks, stop-sell and closed-to-arrival per channel with preview and publish controls." },
      { property: "og:title", content: "Channel Inventory & Availability — AI Hotel OS" },
      { property: "og:description", content: "Unified availability grid across every connected OTA channel." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: InventoryPage,
});

type Draft = {
  room_type_id: string; for_date: string; connection_id: string | null;
  blocked: number; stop_sell: boolean; closed_to_arrival: boolean; note: string | null;
};

const keyOf = (t: string, d: string, c: string | null) => `${t}|${d}|${c ?? "all"}`;

function InventoryPage() {
  const load = useServerFn(listOtaInventory);
  const save = useServerFn(saveOtaInventory);
  const qc = useQueryClient();
  const [days, setDays] = useState(21);
  const [channel, setChannel] = useState<string>("all");
  const [drafts, setDrafts] = useState<Record<string, Draft>>({});
  const [editing, setEditing] = useState<{ type: any; date: string } | null>(null);

  const { data, isLoading } = useQuery({ queryKey: ["ota-inventory", days], queryFn: () => load({ data: { days } }) });

  const dates = useMemo(() => {
    const out: string[] = [];
    for (let i = 0; i < days; i++) out.push(new Date(Date.now() + i * 86400000).toISOString().slice(0, 10));
    return out;
  }, [days]);

  const d: any = data;
  const roomsByType = useMemo(() => {
    const m: Record<string, number> = {};
    for (const r of d?.rooms ?? []) if (r.room_type_id) m[r.room_type_id] = (m[r.room_type_id] ?? 0) + 1;
    return m;
  }, [d]);

  const connectionId = channel === "all" ? null : channel;

  function existing(typeId: string, date: string) {
    return (d?.overrides ?? []).find((o: any) => o.room_type_id === typeId && o.for_date === date && (o.connection_id ?? null) === connectionId);
  }
  function cellState(typeId: string, date: string) {
    const draft = drafts[keyOf(typeId, date, connectionId)];
    const base = existing(typeId, date);
    const total = roomsByType[typeId] ?? 0;
    const blocked = draft ? draft.blocked : Number(base?.blocked ?? 0);
    const stop = draft ? draft.stop_sell : !!base?.stop_sell;
    const cta = draft ? draft.closed_to_arrival : !!base?.closed_to_arrival;
    return { total, blocked, stop, cta, available: Math.max(0, total - blocked), dirty: !!draft };
  }

  const draftList = Object.values(drafts);

  const mut = useMutation({
    mutationFn: (publish: boolean) =>
      save({ data: { publish, rows: draftList.map((x) => ({
        room_type_id: x.room_type_id, connection_id: x.connection_id, for_date: x.for_date,
        available: Math.max(0, (roomsByType[x.room_type_id] ?? 0) - x.blocked),
        blocked: x.blocked, stop_sell: x.stop_sell, closed_to_arrival: x.closed_to_arrival, note: x.note,
      })) } }),
    onSuccess: (r: any, publish) => {
      toast.success(publish ? `Published to ${r.published} channel(s)` : `${r.saved} change(s) saved as draft`);
      setDrafts({});
      qc.invalidateQueries({ queryKey: ["ota-inventory"] });
    },
    onError: (e: any) => toast.error(e.message),
  });

  return (
    <div>
      <PageHeader title="Inventory & Availability" description="Blocks, stop-sell and arrival closures across every connected channel — preview before you publish." />

      <div className="mb-4 flex flex-wrap items-end gap-3">
        <div>
          <Label className="text-xs">Channel scope</Label>
          <Select value={channel} onValueChange={(v) => { setChannel(v); setDrafts({}); }}>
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
            <SelectContent>{[14, 21, 30, 45, 60].map((n) => <SelectItem key={n} value={String(n)}>{n} days</SelectItem>)}</SelectContent>
          </Select>
        </div>
        <div className="ml-auto flex gap-2">
          <Button variant="ghost" disabled={!draftList.length} onClick={() => setDrafts({})}><Undo2 className="mr-1.5 h-4 w-4" /> Discard</Button>
          <Button variant="outline" disabled={!draftList.length || mut.isPending} onClick={() => mut.mutate(false)}><Save className="mr-1.5 h-4 w-4" /> Save draft</Button>
          <Button disabled={!draftList.length || mut.isPending} onClick={() => mut.mutate(true)}>
            {mut.isPending ? <Loader2 className="mr-1.5 h-4 w-4 animate-spin" /> : <Send className="mr-1.5 h-4 w-4" />} Publish to channels
          </Button>
        </div>
      </div>

      {draftList.length > 0 && (
        <div className="mb-4 rounded-xl border bg-card p-4">
          <div className="mb-2 text-sm font-medium">Change preview ({draftList.length})</div>
          <div className="flex flex-wrap gap-2">
            {draftList.map((x) => {
              const t = (d?.roomTypes ?? []).find((rt: any) => rt.id === x.room_type_id);
              return (
                <Badge key={keyOf(x.room_type_id, x.for_date, x.connection_id)} variant="outline" className="text-[11px]">
                  {t?.name} · {x.for_date} · block {x.blocked}{x.stop_sell ? " · stop-sell" : ""}{x.closed_to_arrival ? " · CTA" : ""}
                </Badge>
              );
            })}
          </div>
        </div>
      )}

      <div className="overflow-x-auto rounded-xl border bg-card">
        {isLoading ? (
          <div className="p-10 text-center text-sm text-muted-foreground">Loading availability…</div>
        ) : (
          <table className="w-full border-collapse text-sm">
            <thead>
              <tr>
                <th className="sticky left-0 z-10 bg-card px-3 py-2 text-left text-xs font-medium text-muted-foreground">Room type</th>
                {dates.map((dt) => {
                  const dd = new Date(dt);
                  const weekend = dd.getDay() === 0 || dd.getDay() === 6;
                  return (
                    <th key={dt} className={cn("px-1 py-2 text-center text-[11px] font-medium", weekend ? "text-primary" : "text-muted-foreground")}>
                      <div>{dd.toLocaleDateString("en-IN", { day: "2-digit" })}</div>
                      <div>{dd.toLocaleDateString("en-IN", { month: "short" })}</div>
                    </th>
                  );
                })}
              </tr>
            </thead>
            <tbody>
              {(d?.roomTypes ?? []).map((t: any) => (
                <tr key={t.id} className="border-t">
                  <td className="sticky left-0 z-10 bg-card px-3 py-2">
                    <div className="font-medium">{t.name}</div>
                    <div className="text-xs text-muted-foreground">{roomsByType[t.id] ?? 0} rooms</div>
                  </td>
                  {dates.map((dt) => {
                    const s = cellState(t.id, dt);
                    return (
                      <td key={dt} className="p-0.5">
                        <button
                          onClick={() => setEditing({ type: t, date: dt })}
                          className={cn(
                            "h-11 w-full min-w-[42px] rounded-md border text-xs transition-colors hover:border-primary",
                            s.stop ? "border-destructive/40 bg-destructive/10 text-destructive"
                              : s.blocked > 0 ? "border-amber-500/40 bg-amber-500/10 text-amber-700"
                              : "bg-background",
                            s.dirty && "ring-2 ring-primary",
                          )}
                        >
                          {s.stop ? <Ban className="mx-auto h-3.5 w-3.5" /> : <span className="tabular-nums">{s.available}</span>}
                          {s.cta && <div className="text-[9px] leading-none">CTA</div>}
                        </button>
                      </td>
                    );
                  })}
                </tr>
              ))}
              {(d?.roomTypes ?? []).length === 0 && (
                <tr><td className="p-8 text-center text-sm text-muted-foreground" colSpan={dates.length + 1}>Add room types first.</td></tr>
              )}
            </tbody>
          </table>
        )}
      </div>

      <CellDialog
        open={!!editing}
        typeName={editing?.type?.name ?? ""}
        date={editing?.date ?? ""}
        total={editing ? (roomsByType[editing.type.id] ?? 0) : 0}
        initial={editing ? cellState(editing.type.id, editing.date) : null}
        onClose={() => setEditing(null)}
        onApply={(v) => {
          if (!editing) return;
          const k = keyOf(editing.type.id, editing.date, connectionId);
          setDrafts((prev) => ({ ...prev, [k]: {
            room_type_id: editing.type.id, for_date: editing.date, connection_id: connectionId,
            blocked: v.blocked, stop_sell: v.stop_sell, closed_to_arrival: v.closed_to_arrival, note: v.note || null,
          } }));
          setEditing(null);
        }}
      />
    </div>
  );
}

function CellDialog({ open, typeName, date, total, initial, onClose, onApply }: {
  open: boolean; typeName: string; date: string; total: number;
  initial: { blocked: number; stop: boolean; cta: boolean } | null;
  onClose: () => void; onApply: (v: { blocked: number; stop_sell: boolean; closed_to_arrival: boolean; note: string }) => void;
}) {
  const [blocked, setBlocked] = useState(0);
  const [stop, setStop] = useState(false);
  const [cta, setCta] = useState(false);
  const [note, setNote] = useState("");
  const [seeded, setSeeded] = useState("");

  if (open && initial && seeded !== `${typeName}${date}`) {
    setSeeded(`${typeName}${date}`);
    setBlocked(initial.blocked); setStop(initial.stop); setCta(initial.cta); setNote("");
  }

  return (
    <Dialog open={open} onOpenChange={(o) => { if (!o) { setSeeded(""); onClose(); } }}>
      <DialogContent>
        <DialogHeader><DialogTitle>{typeName} — {date}</DialogTitle></DialogHeader>
        <div className="space-y-4">
          <div>
            <Label>Rooms blocked from channels (of {total})</Label>
            <Input type="number" min={0} max={total} value={blocked} onChange={(e) => setBlocked(Number(e.target.value))} />
          </div>
          <div className="flex items-center justify-between rounded-lg border p-3"><span className="text-sm">Stop-sell</span><Switch checked={stop} onCheckedChange={setStop} /></div>
          <div className="flex items-center justify-between rounded-lg border p-3"><span className="text-sm">Closed to arrival</span><Switch checked={cta} onCheckedChange={setCta} /></div>
          <div><Label>Note (optional)</Label><Input value={note} onChange={(e) => setNote(e.target.value)} placeholder="e.g. renovation, group hold" /></div>
        </div>
        <DialogFooter>
          <Button variant="ghost" onClick={() => { setSeeded(""); onClose(); }}>Cancel</Button>
          <Button onClick={() => { setSeeded(""); onApply({ blocked, stop_sell: stop, closed_to_arrival: cta, note }); }}>Stage change</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
