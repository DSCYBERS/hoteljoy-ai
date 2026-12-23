import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import {
  listOtaConnections, listOtaEvents, updateOtaConnection, deleteOtaConnection,
  queueOtaJob, retryOtaJob, runOtaSyncNow, getOtaConnection,
  otaSyncHealth, listOtaConflicts, resolveOtaConflict,
} from "@/lib/ota.functions";
import { PageHeader } from "@/components/page-header";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { cn } from "@/lib/utils";
import { STATUS_LABEL, STATUS_TONE, HEALTH_TONE, JOB_KIND_LABEL, capsOf, CAPABILITY_LABEL } from "@/lib/ota/catalog";
import { useState } from "react";
import { toast } from "sonner";
import { useRealtimeRefresh } from "@/lib/use-realtime-refresh";
import {
  Plug, RefreshCw, Play, Pause, Trash2, AlertTriangle, CheckCircle2, Store,
  Boxes, Tags, RotateCcw, Activity, BarChart3, ShieldAlert, Gauge, Timer,
  FileText,
} from "lucide-react";
import { Input } from "@/components/ui/input";

export const Route = createFileRoute("/_authenticated/ota/")({
  head: () => ({
    meta: [
      { title: "OTA Control Center — AI Hotel OS" },
      { name: "description", content: "Monitor connected OTA channels, sync status, API health and retry failed jobs." },
      { property: "og:title", content: "OTA Control Center — AI Hotel OS" },
      { property: "og:description", content: "Connected accounts, sync status, API health and retry controls." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: OtaControlCenter,
});

function ago(iso: string | null | undefined) {
  if (!iso) return "never";
  const s = Math.floor((Date.now() - new Date(iso).getTime()) / 1000);
  if (s < 60) return `${s}s ago`;
  if (s < 3600) return `${Math.floor(s / 60)}m ago`;
  if (s < 86400) return `${Math.floor(s / 3600)}h ago`;
  return `${Math.floor(s / 86400)}d ago`;
}

function OtaControlCenter() {
  const list = useServerFn(listOtaConnections);
  const events = useServerFn(listOtaEvents);
  const update = useServerFn(updateOtaConnection);
  const remove = useServerFn(deleteOtaConnection);
  const queue = useServerFn(queueOtaJob);
  const syncAll = useServerFn(runOtaSyncNow);
  const qc = useQueryClient();
  const [detail, setDetail] = useState<string | null>(null);

  // Live updates over Supabase Realtime; the slower poll is only a fallback for
  // when the websocket is unavailable.
  const live = useRealtimeRefresh(
    "ota-control-center",
    ["ota_connections", "ota_sync_events", "ota_sync_jobs", "ota_reservations"],
    [["ota-connections"], ["ota-events"], ["ota-sla"], ["ota-conflicts"]],
  );

  const conns = useQuery({ queryKey: ["ota-connections"], queryFn: () => list(), refetchInterval: 120_000 });
  const evts = useQuery({ queryKey: ["ota-events"], queryFn: () => events({ data: { level: "all", limit: 40 } }), refetchInterval: 120_000 });

  function refresh() {
    qc.invalidateQueries({ queryKey: ["ota-connections"] });
    qc.invalidateQueries({ queryKey: ["ota-events"] });
    qc.invalidateQueries({ queryKey: ["ota-connection"] });
  }

  const patch = useMutation({
    mutationFn: (d: any) => update({ data: d }),
    onSuccess: () => { toast.success("Connection updated"); refresh(); },
    onError: (e: any) => toast.error(e.message),
  });
  const del = useMutation({
    mutationFn: (id: string) => remove({ data: { id } }),
    onSuccess: () => { toast.success("Connection removed"); refresh(); },
    onError: (e: any) => toast.error(e.message),
  });
  const job = useMutation({
    mutationFn: (d: any) => queue({ data: d }),
    onSuccess: () => { toast.success("Job queued and processed"); refresh(); },
    onError: (e: any) => toast.error(e.message),
  });
  const all = useMutation({
    mutationFn: () => syncAll({}),
    onSuccess: (r: any) => { toast.success(`Sync run complete — ${r?.processed ?? 0} job(s) processed`); refresh(); },
    onError: (e: any) => toast.error(e.message),
  });

  const rows = conns.data ?? [];
  const connected = rows.filter((c: any) => c.status === "connected").length;
  const failing = rows.filter((c: any) => c.health === "down" || c.status === "error").length;
  const degraded = rows.filter((c: any) => c.health === "degraded").length;

  return (
    <div>
      <PageHeader title="OTA Control Center" description="Connected channels, synchronisation status, API health and recovery controls." />

      <div className="mb-6 flex flex-wrap gap-2">
        <Link to="/ota/marketplace"><Button><Store className="mr-2 h-4 w-4" /> Marketplace</Button></Link>
        <Link to="/ota/connect"><Button variant="secondary"><Plug className="mr-2 h-4 w-4" /> Connect a channel</Button></Link>
        <Link to="/ota/import"><Button variant="outline"><FileText className="mr-2 h-4 w-4" /> Import bookings</Button></Link>
        <Link to="/ota/inventory"><Button variant="outline"><Boxes className="mr-2 h-4 w-4" /> Inventory</Button></Link>
        <Link to="/ota/rates"><Button variant="outline"><Tags className="mr-2 h-4 w-4" /> Rates</Button></Link>
        <Link to="/ota/analytics"><Button variant="outline"><BarChart3 className="mr-2 h-4 w-4" /> Analytics & alerts</Button></Link>
        <Button variant="outline" onClick={() => all.mutate()} disabled={all.isPending}>
          <RefreshCw className={cn("mr-2 h-4 w-4", all.isPending && "animate-spin")} /> Sync all now
        </Button>
        <Badge
          variant={live === "live" ? "secondary" : "outline"}
          className="gap-1.5 self-center"
          title={live === "live" ? "Receiving live channel updates" : "Live updates unavailable — falling back to polling"}
        >
          <span
            className={cn(
              "h-1.5 w-1.5 rounded-full",
              live === "live" ? "bg-emerald-500" : live === "offline" ? "bg-destructive" : "bg-amber-500",
            )}
          />
          {live === "live" ? "Live" : live === "offline" ? "Polling" : "Connecting"}
        </Badge>
      </div>

      <div className="mb-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Kpi label="Channels" value={rows.length} icon={Plug} />
        <Kpi label="Connected" value={connected} icon={CheckCircle2} tone="text-emerald-600" />
        <Kpi label="Degraded" value={degraded} icon={Activity} tone="text-amber-600" />
        <Kpi label="Failing" value={failing} icon={AlertTriangle} tone="text-destructive" />
      </div>

      <Tabs defaultValue="channels">
        <TabsList>
          <TabsTrigger value="channels">Channels</TabsTrigger>
          <TabsTrigger value="health">Sync health (SLA)</TabsTrigger>
          <TabsTrigger value="conflicts">Overbooking</TabsTrigger>
          <TabsTrigger value="activity">Sync activity</TabsTrigger>
        </TabsList>

        <TabsContent value="channels" className="mt-4">
          {rows.length === 0 && (
            <div className="rounded-xl border bg-card p-10 text-center">
              <div className="text-sm text-muted-foreground">No channels yet.</div>
              <Link to="/ota/marketplace"><Button className="mt-4"><Store className="mr-2 h-4 w-4" /> Browse the marketplace</Button></Link>
            </div>
          )}
          <div className="grid gap-4 lg:grid-cols-2">
            {rows.map((c: any) => {
              const p = c.ota_providers ?? {};
              const caps = capsOf(p.capabilities);
              return (
                <div key={c.id} className="rounded-xl border bg-card p-4">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-display font-semibold">{c.label}</span>
                        <Badge className={STATUS_TONE[c.status]} variant="secondary">{STATUS_LABEL[c.status]}</Badge>
                        <Badge className={HEALTH_TONE[c.health]} variant="secondary">{c.health}</Badge>
                      </div>
                      <div className="text-xs text-muted-foreground">
                        {p.name} · {c.external_property_name ?? "no property mapped"} · commission {Number(c.commission_pct)}%
                      </div>
                    </div>
                    <div className="text-right text-xs text-muted-foreground">
                      <div>last sync {ago(c.last_sync_at)}</div>
                      <div>ok {ago(c.last_success_at)}</div>
                    </div>
                  </div>

                  <div className="mt-3 flex flex-wrap gap-1">
                    {caps.map((k) => <Badge key={k} variant="outline" className="text-[11px]">{CAPABILITY_LABEL[k]}</Badge>)}
                  </div>

                  {c.last_error && (
                    <div className="mt-3 rounded-lg bg-destructive/10 p-3 text-xs text-destructive">
                      <div className="font-medium">API error ({c.consecutive_failures} consecutive)</div>
                      <div>{c.last_error}</div>
                    </div>
                  )}
                  {c.status === "pending_approval" && (
                    <div className="mt-3 rounded-lg bg-amber-500/10 p-3 text-xs text-amber-700">
                      This partner issues API credentials only after a signed agreement and certification. Complete the checklist in the wizard, then activate.
                    </div>
                  )}

                  <div className="mt-4 flex flex-wrap gap-2">
                    <Button size="sm" variant="secondary" onClick={() => job.mutate({ connection_id: c.id, kind: "pull_reservations", run: true })} disabled={job.isPending}>
                      <RefreshCw className="mr-1.5 h-3.5 w-3.5" /> Sync bookings
                    </Button>
                    <Button size="sm" variant="outline" onClick={() => job.mutate({ connection_id: c.id, kind: "test_sync", run: true })} disabled={job.isPending}>
                      Test
                    </Button>
                    {c.status === "connected" ? (
                      <Button size="sm" variant="outline" onClick={() => patch.mutate({ id: c.id, status: "paused" })}>
                        <Pause className="mr-1.5 h-3.5 w-3.5" /> Pause
                      </Button>
                    ) : (
                      <Button size="sm" variant="outline" onClick={() => patch.mutate({ id: c.id, status: "connected" })}>
                        <Play className="mr-1.5 h-3.5 w-3.5" /> Activate
                      </Button>
                    )}
                    <Button size="sm" variant="ghost" onClick={() => setDetail(c.id)}>Jobs & history</Button>
                    <Link to="/ota/connect" search={{ id: c.id }}><Button size="sm" variant="ghost">Setup wizard</Button></Link>
                    <Button size="sm" variant="ghost" className="text-destructive" onClick={() => { if (confirm(`Remove ${c.label}?`)) del.mutate(c.id); }}>
                      <Trash2 className="h-3.5 w-3.5" />
                    </Button>
                  </div>
                </div>
              );
            })}
          </div>
        </TabsContent>

        <TabsContent value="health" className="mt-4">
          <SlaPanel />
        </TabsContent>

        <TabsContent value="conflicts" className="mt-4">
          <ConflictsPanel />
        </TabsContent>

        <TabsContent value="activity" className="mt-4">
          <div className="rounded-xl border bg-card overflow-x-auto">
            <Table>
              <TableHeader><TableRow>
                <TableHead>When</TableHead><TableHead>Channel</TableHead><TableHead>Event</TableHead><TableHead>Message</TableHead>
              </TableRow></TableHeader>
              <TableBody>
                {(evts.data ?? []).map((e: any) => (
                  <TableRow key={e.id}>
                    <TableCell className="whitespace-nowrap text-xs text-muted-foreground">{ago(e.created_at)}</TableCell>
                    <TableCell className="text-sm">{e.ota_connections?.label ?? "—"}</TableCell>
                    <TableCell>
                      <Badge variant="secondary" className={e.level === "error" ? "bg-destructive/15 text-destructive" : e.level === "warn" ? "bg-amber-500/15 text-amber-600" : ""}>
                        {e.kind}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-sm">{e.message}</TableCell>
                  </TableRow>
                ))}
                {(evts.data ?? []).length === 0 && (
                  <TableRow><TableCell colSpan={4} className="py-8 text-center text-sm text-muted-foreground">No sync activity yet.</TableCell></TableRow>
                )}
              </TableBody>
            </Table>
          </div>
        </TabsContent>
      </Tabs>

      <JobsDialog id={detail} onClose={() => setDetail(null)} onChanged={refresh} />
    </div>
  );
}

function Kpi({ label, value, icon: Icon, tone }: { label: string; value: number; icon: any; tone?: string }) {
  return (
    <div className="rounded-xl border bg-card p-4">
      <div className="flex items-center justify-between">
        <span className="text-xs uppercase tracking-wide text-muted-foreground">{label}</span>
        <Icon className={cn("h-4 w-4 text-muted-foreground", tone)} />
      </div>
      <div className="mt-2 font-display text-2xl font-semibold">{value}</div>
    </div>
  );
}

function JobsDialog({ id, onClose, onChanged }: { id: string | null; onClose: () => void; onChanged: () => void }) {
  const get = useServerFn(getOtaConnection);
  const retry = useServerFn(retryOtaJob);
  const { data } = useQuery({
    queryKey: ["ota-connection", id],
    queryFn: () => get({ data: { id: id! } }),
    enabled: !!id,
  });
  const mut = useMutation({
    mutationFn: (jid: string) => retry({ data: { id: jid } }),
    onSuccess: () => { toast.success("Job retried"); onChanged(); },
    onError: (e: any) => toast.error(e.message),
  });

  return (
    <Dialog open={!!id} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-w-3xl">
        <DialogHeader><DialogTitle>{(data as any)?.connection?.label ?? "Channel"} — jobs & history</DialogTitle></DialogHeader>
        <div className="max-h-[60vh] space-y-6 overflow-y-auto">
          <div>
            <div className="mb-2 text-sm font-medium">Sync jobs</div>
            <Table>
              <TableHeader><TableRow>
                <TableHead>Kind</TableHead><TableHead>Status</TableHead><TableHead>Attempts</TableHead><TableHead>Error</TableHead><TableHead></TableHead>
              </TableRow></TableHeader>
              <TableBody>
                {((data as any)?.jobs ?? []).map((j: any) => (
                  <TableRow key={j.id}>
                    <TableCell className="text-sm">{JOB_KIND_LABEL[j.kind] ?? j.kind}</TableCell>
                    <TableCell><Badge variant="secondary" className={j.status === "failed" || j.status === "dead" ? "bg-destructive/15 text-destructive" : j.status === "succeeded" ? "bg-emerald-500/15 text-emerald-600" : ""}>{j.status}</Badge></TableCell>
                    <TableCell className="text-xs">{j.attempts}/{j.max_attempts}</TableCell>
                    <TableCell className="max-w-[240px] truncate text-xs text-muted-foreground">{j.error ?? "—"}</TableCell>
                    <TableCell className="text-right">
                      {(j.status === "failed" || j.status === "dead") && (
                        <Button size="sm" variant="outline" onClick={() => mut.mutate(j.id)} disabled={mut.isPending}>
                          <RotateCcw className="mr-1.5 h-3.5 w-3.5" /> Retry
                        </Button>
                      )}
                    </TableCell>
                  </TableRow>
                ))}
                {((data as any)?.jobs ?? []).length === 0 && (
                  <TableRow><TableCell colSpan={5} className="py-6 text-center text-sm text-muted-foreground">No jobs yet.</TableCell></TableRow>
                )}
              </TableBody>
            </Table>
          </div>
          <div>
            <div className="mb-2 text-sm font-medium">Recent bookings from this channel</div>
            <Table>
              <TableHeader><TableRow>
                <TableHead>Booking</TableHead><TableHead>Guest</TableHead><TableHead>Stay</TableHead><TableHead className="text-right">Net</TableHead>
              </TableRow></TableHeader>
              <TableBody>
                {((data as any)?.ledger ?? []).map((r: any) => (
                  <TableRow key={r.id}>
                    <TableCell className="font-mono text-xs">{r.external_booking_id}</TableCell>
                    <TableCell className="text-sm">{r.guest_name}</TableCell>
                    <TableCell className="text-xs">{r.check_in} → {r.check_out}</TableCell>
                    <TableCell className="text-right text-sm">₹{Number(r.net_amount).toLocaleString("en-IN")}</TableCell>
                  </TableRow>
                ))}
                {((data as any)?.ledger ?? []).length === 0 && (
                  <TableRow><TableCell colSpan={4} className="py-6 text-center text-sm text-muted-foreground">No bookings imported yet.</TableCell></TableRow>
                )}
              </TableBody>
            </Table>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}

function ms(v: number) {
  if (!v) return "—";
  return v < 1000 ? `${v} ms` : `${(v / 1000).toFixed(1)} s`;
}

function SlaPanel() {
  const load = useServerFn(otaSyncHealth);
  const [window, setWindow] = useState<"d1" | "d7">("d1");
  const q = useQuery({ queryKey: ["ota-sla"], queryFn: () => load(), refetchInterval: 60_000 });
  const d: any = q.data;
  const o = d?.overall?.[window];

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-2">
        <Button size="sm" variant={window === "d1" ? "default" : "outline"} onClick={() => setWindow("d1")}>Last 24h</Button>
        <Button size="sm" variant={window === "d7" ? "default" : "outline"} onClick={() => setWindow("d7")}>Last 7 days</Button>
        <span className="ml-auto text-xs text-muted-foreground">{d ? `updated ${ago(d.generatedAt)}` : "loading…"}</span>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Kpi label="Sync jobs" value={o?.total ?? 0} icon={RefreshCw} />
        <Kpi label="Succeeded" value={o?.succeeded ?? 0} icon={CheckCircle2} tone="text-emerald-600" />
        <Kpi label="Failure rate %" value={o?.failure_rate_pct ?? 0} icon={AlertTriangle} tone={(o?.failure_rate_pct ?? 0) > 10 ? "text-destructive" : undefined} />
        <div className="rounded-xl border bg-card p-4">
          <div className="flex items-center justify-between">
            <span className="text-xs uppercase tracking-wide text-muted-foreground">Avg latency</span>
            <Timer className="h-4 w-4 text-muted-foreground" />
          </div>
          <div className="mt-2 font-display text-2xl font-semibold">{ms(o?.avg_latency_ms ?? 0)}</div>
          <div className="text-xs text-muted-foreground">p95 {ms(o?.p95_latency_ms ?? 0)}</div>
        </div>
      </div>

      <div className="overflow-x-auto rounded-xl border bg-card">
        <Table>
          <TableHeader><TableRow>
            <TableHead>Channel</TableHead><TableHead>Last successful sync</TableHead>
            <TableHead className="text-right">Jobs</TableHead><TableHead className="text-right">Failures</TableHead>
            <TableHead className="text-right">Failure rate</TableHead><TableHead className="text-right">Avg latency</TableHead>
            <TableHead className="text-right">p95</TableHead>
          </TableRow></TableHeader>
          <TableBody>
            {(d?.channels ?? []).map((c: any) => {
              const w = c[window];
              const stale = c.minutes_since_success === null || c.minutes_since_success > 120;
              return (
                <TableRow key={c.connection_id}>
                  <TableCell>
                    <div className="font-medium">{c.name}</div>
                    <div className="text-xs text-muted-foreground">{c.status} · {c.health}</div>
                  </TableCell>
                  <TableCell className={cn("text-sm", stale && "text-destructive")}>
                    {ago(c.last_success_at)}
                    {c.last_error && <div className="text-xs text-destructive">{c.last_error}</div>}
                  </TableCell>
                  <TableCell className="text-right text-sm">{w.total}</TableCell>
                  <TableCell className="text-right text-sm">{w.failed}</TableCell>
                  <TableCell className={cn("text-right text-sm", w.failure_rate_pct > 10 ? "text-destructive" : "text-muted-foreground")}>{w.failure_rate_pct}%</TableCell>
                  <TableCell className="text-right text-sm">{ms(w.avg_latency_ms)}</TableCell>
                  <TableCell className="text-right text-sm">{ms(w.p95_latency_ms)}</TableCell>
                </TableRow>
              );
            })}
            {(d?.channels ?? []).length === 0 && (
              <TableRow><TableCell colSpan={7} className="py-8 text-center text-sm text-muted-foreground">No channels to measure yet.</TableCell></TableRow>
            )}
          </TableBody>
        </Table>
      </div>
    </div>
  );
}

function ConflictsPanel() {
  const load = useServerFn(listOtaConflicts);
  const resolve = useServerFn(resolveOtaConflict);
  const qc = useQueryClient();
  const [filter, setFilter] = useState<"open" | "all" | "resolved">("open");
  const [note, setNote] = useState<Record<string, string>>({});
  const q = useQuery({ queryKey: ["ota-conflicts", filter], queryFn: () => load({ data: { status: filter } }), refetchInterval: 30_000 });
  const mut = useMutation({
    mutationFn: (d: any) => resolve({ data: d }),
    onSuccess: () => { toast.success("Conflict updated"); qc.invalidateQueries({ queryKey: ["ota-conflicts"] }); },
    onError: (e: any) => toast.error(e.message),
  });
  const rows = (q.data ?? []) as any[];

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-2">
        {(["open", "resolved", "all"] as const).map((f) => (
          <Button key={f} size="sm" variant={filter === f ? "default" : "outline"} onClick={() => setFilter(f)} className="capitalize">{f}</Button>
        ))}
        <span className="ml-auto flex items-center gap-1.5 text-xs text-muted-foreground">
          <ShieldAlert className="h-3.5 w-3.5" /> Availability is locked per date before a booking is accepted; anything that still collides lands here.
        </span>
      </div>

      {rows.length === 0 && (
        <div className="rounded-xl border bg-card p-10 text-center text-sm text-muted-foreground">
          No {filter === "all" ? "" : filter} overbooking conflicts. Inventory locks are holding.
        </div>
      )}

      <div className="grid gap-3">
        {rows.map((c) => (
          <div key={c.id} className="rounded-xl border bg-card p-4">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <div className="flex items-center gap-2">
                  <span className="font-medium">{c.guest_name}</span>
                  <Badge variant="secondary" className={c.status === "open" ? "bg-destructive/15 text-destructive" : c.status === "auto_cancelled" ? "bg-amber-500/15 text-amber-700" : "bg-emerald-500/15 text-emerald-700"}>
                    {String(c.status).replace(/_/g, " ")}
                  </Badge>
                  <Badge variant="outline">{String(c.auto_action ?? "—").replace(/_/g, " ")}</Badge>
                </div>
                <div className="text-xs text-muted-foreground">
                  {c.ota_connections?.label} · booking {c.external_booking_id} · {c.check_in} → {c.check_out} · {c.room_types?.name ?? "unmapped type"}
                  {c.rooms?.number && ` · offered room ${c.rooms.number}`}
                </div>
                {(c.conflict_dates ?? []).length > 0 && (
                  <div className="mt-1 text-xs text-destructive">Sold out on: {(c.conflict_dates as string[]).join(", ")}</div>
                )}
                {c.resolution && <div className="mt-1 text-xs text-muted-foreground">Resolution: {c.resolution}</div>}
              </div>
              <div className="text-xs text-muted-foreground">{ago(c.created_at)}</div>
            </div>

            {["open", "auto_cancelled"].includes(c.status) && (
              <div className="mt-3 flex flex-wrap items-center gap-2">
                <Input
                  className="h-9 max-w-xs"
                  placeholder="Resolution note (guest contacted, room swapped…)"
                  value={note[c.id] ?? ""}
                  onChange={(e) => setNote({ ...note, [c.id]: e.target.value })}
                />
                <Button size="sm" onClick={() => mut.mutate({ id: c.id, status: "relocated", resolution: note[c.id] || "Guest relocated" })}>Mark relocated</Button>
                <Button size="sm" variant="outline" onClick={() => mut.mutate({ id: c.id, status: "resolved", resolution: note[c.id] || "Resolved manually" })}>Resolved</Button>
                <Button size="sm" variant="ghost" onClick={() => mut.mutate({ id: c.id, status: "ignored", resolution: note[c.id] || "No action needed" })}>Ignore</Button>
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
