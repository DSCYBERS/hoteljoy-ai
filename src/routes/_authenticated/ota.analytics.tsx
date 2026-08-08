import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import {
  otaAnalytics, otaAiInsights, getOtaNotificationPrefs, saveOtaNotificationPrefs,
  listRateParity, runRateParityNow,
} from "@/lib/ota.functions";
import { PageHeader } from "@/components/page-header";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Switch } from "@/components/ui/switch";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import {
  ResponsiveContainer, LineChart, Line, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip as RTooltip,
} from "recharts";
import {
  Download, FileSpreadsheet, RefreshCw, Sparkles, IndianRupee, Percent, CalendarDays,
  TrendingUp, Bell, Store, Scale,
} from "lucide-react";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/_authenticated/ota/analytics")({
  head: () => ({
    meta: [
      { title: "OTA Analytics & Alerts — AI Hotel OS" },
      { name: "description", content: "Channel revenue, commission, ADR, RevPAR and booking pace with downloadable reports and sync alert preferences." },
      { property: "og:title", content: "OTA Analytics & Alerts — AI Hotel OS" },
      { property: "og:description", content: "Channel performance dashboards, downloadable reports and notification preferences." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: OtaAnalyticsPage,
});

const inr = (n: number) => "₹" + Number(n || 0).toLocaleString("en-IN");

function download(blob: Blob, filename: string) {
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = filename;
  a.click();
  URL.revokeObjectURL(a.href);
}

function csv(rows: Record<string, any>[], filename: string) {
  if (!rows.length) return toast.error("Nothing to export yet.");
  const keys = Object.keys(rows[0]!);
  const esc = (v: any) => `"${String(v ?? "").replace(/"/g, '""')}"`;
  const body = [keys.join(","), ...rows.map((r) => keys.map((k) => esc(r[k])).join(","))].join("\n");
  download(new Blob([body], { type: "text/csv;charset=utf-8" }), filename);
  toast.success("CSV downloaded");
}

async function xlsx(sheets: { name: string; rows: Record<string, any>[] }[], filename: string) {
  const usable = sheets.filter((s) => s.rows.length);
  if (!usable.length) return toast.error("Nothing to export yet.");
  const XLSX = await import("xlsx");
  const wb = XLSX.utils.book_new();
  for (const s of usable) {
    XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(s.rows), s.name.slice(0, 31));
  }
  const buf = XLSX.write(wb, { bookType: "xlsx", type: "array" });
  download(
    new Blob([buf], { type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" }),
    filename,
  );
  toast.success("Excel workbook downloaded");
}

const ALERTS: { key: string; label: string; help: string }[] = [
  { key: "sync_failed", label: "Sync failures", help: "A booking, rate or availability push to a channel failed." },
  { key: "api_outage", label: "Channel API outage", help: "Repeated failures suggest the partner API is down." },
  { key: "credential_expiry", label: "Credential expiry", help: "API keys or tokens are close to expiring." },
  { key: "pricing_conflict", label: "Pricing conflicts", help: "Overlapping rate rules or rates rejected by a channel." },
  { key: "inventory_conflict", label: "Inventory conflicts", help: "Availability on a channel disagrees with the PMS." },
  { key: "overbooking_risk", label: "Overbooking risk", help: "An imported booking has no free room of that type." },
  { key: "new_booking", label: "New OTA bookings", help: "A new reservation arrived from a channel." },
  { key: "modification", label: "Booking modifications", help: "A channel booking was amended." },
  { key: "cancellation", label: "Cancellations", help: "A channel booking was cancelled." },
];

function OtaAnalyticsPage() {
  const analytics = useServerFn(otaAnalytics);
  const ai = useServerFn(otaAiInsights);
  const getPrefs = useServerFn(getOtaNotificationPrefs);
  const savePrefs = useServerFn(saveOtaNotificationPrefs);
  const qc = useQueryClient();
  const [days, setDays] = useState(30);

  const stats = useQuery({
    queryKey: ["ota-analytics", days],
    queryFn: () => analytics({ data: { days } }),
    refetchInterval: 30_000,
  });

  const prefsQ = useQuery({ queryKey: ["ota-prefs"], queryFn: () => getPrefs() });
  const [prefs, setPrefs] = useState<Record<string, boolean>>({});
  useEffect(() => { if (prefsQ.data) setPrefs(prefsQ.data as Record<string, boolean>); }, [prefsQ.data]);

  const saveMut = useMutation({
    mutationFn: (next: Record<string, boolean>) => savePrefs({ data: { prefs: next } }),
    onSuccess: () => { toast.success("Notification preferences saved"); qc.invalidateQueries({ queryKey: ["ota-prefs"] }); },
    onError: (e: any) => toast.error(e?.message ?? "Could not save preferences"),
  });

  const insightsMut = useMutation({
    mutationFn: () => ai({}),
    onError: (e: any) => toast.error(e?.message ?? "AI is unavailable right now"),
  });

  const d = stats.data as any;
  const t = d?.totals;
  const channels = (d?.byChannel ?? []) as any[];
  const pace = (d?.pace ?? []) as { date: string; bookings: number }[];

  const channelRows = channels.map((c) => ({
    Channel: c.name,
    Provider: c.provider,
    Bookings: c.bookings,
    Cancelled: c.cancelled,
    "Cancellation %": c.cancellation_rate,
    "Room nights": c.room_nights,
    "Gross (INR)": c.gross,
    "Commission %": c.commission_pct,
    "Commission (INR)": c.commission,
    "Net (INR)": c.net,
    "ADR (INR)": c.adr,
  }));
  const summaryRows = t
    ? [{
        Period: `Last ${days} days`,
        "Gross (INR)": t.gross,
        "Commission (INR)": t.commission,
        "Net (INR)": t.net,
        Bookings: t.bookings,
        Cancelled: t.cancelled,
        "ADR (INR)": t.adr,
        "RevPAR (INR)": t.revpar,
        "Occupancy %": t.occupancy_pct,
        "Direct gross (INR)": t.direct_gross,
        "Direct bookings": t.direct_bookings,
        "OTA share %": t.ota_share_pct,
      }]
    : [];

  return (
    <div>
      <PageHeader
        title="OTA Analytics & Alerts"
        description="Channel performance, commission economics and booking pace — with downloadable reports and configurable alerts."
      />

      <div className="mb-6 flex flex-wrap items-center gap-2">
        <Link to="/ota"><Button variant="secondary">Control Center</Button></Link>
        <Link to="/ota/marketplace"><Button variant="outline"><Store className="mr-2 h-4 w-4" /> Marketplace</Button></Link>
        <Select value={String(days)} onValueChange={(v) => setDays(Number(v))}>
          <SelectTrigger className="w-[170px]"><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value="7">Last 7 days</SelectItem>
            <SelectItem value="30">Last 30 days</SelectItem>
            <SelectItem value="90">Last 90 days</SelectItem>
            <SelectItem value="180">Last 180 days</SelectItem>
            <SelectItem value="365">Last 365 days</SelectItem>
          </SelectContent>
        </Select>
        <Button variant="outline" onClick={() => stats.refetch()} disabled={stats.isFetching}>
          <RefreshCw className={cn("mr-2 h-4 w-4", stats.isFetching && "animate-spin")} /> Refresh
        </Button>
        <Button variant="outline" onClick={() => csv(channelRows, `ota-channels-${days}d.csv`)}>
          <Download className="mr-2 h-4 w-4" /> CSV
        </Button>
        <Button
          variant="outline"
          onClick={() => xlsx(
            [
              { name: "Summary", rows: summaryRows },
              { name: "Channels", rows: channelRows },
              { name: "Booking pace", rows: pace.map((p) => ({ Date: p.date, Bookings: p.bookings })) },
            ],
            `ota-analytics-${days}d.xlsx`,
          )}
        >
          <FileSpreadsheet className="mr-2 h-4 w-4" /> Excel
        </Button>
      </div>

      {stats.isError && (
        <div className="mb-6 rounded-xl border border-destructive/40 bg-destructive/10 p-4 text-sm text-destructive">
          Could not load analytics: {(stats.error as any)?.message ?? "unknown error"}
        </div>
      )}

      <div className="mb-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Kpi label="OTA gross" value={inr(t?.gross ?? 0)} icon={IndianRupee} />
        <Kpi label="Commission" value={inr(t?.commission ?? 0)} icon={Percent} tone="text-amber-600" />
        <Kpi label="Net revenue" value={inr(t?.net ?? 0)} icon={TrendingUp} tone="text-emerald-600" />
        <Kpi label="Bookings" value={String(t?.bookings ?? 0)} icon={CalendarDays} />
        <Kpi label="ADR" value={inr(t?.adr ?? 0)} icon={IndianRupee} />
        <Kpi label="RevPAR" value={inr(t?.revpar ?? 0)} icon={IndianRupee} />
        <Kpi label="Occupancy" value={`${t?.occupancy_pct ?? 0}%`} icon={Percent} />
        <Kpi label="OTA share of revenue" value={`${t?.ota_share_pct ?? 0}%`} icon={Percent} />
      </div>

      <Tabs defaultValue="performance">
        <TabsList>
          <TabsTrigger value="performance">Performance</TabsTrigger>
          <TabsTrigger value="channels">Channels</TabsTrigger>
          <TabsTrigger value="ai">AI OTA Manager</TabsTrigger>
          <TabsTrigger value="parity">Rate parity</TabsTrigger>
          <TabsTrigger value="alerts">Alert preferences</TabsTrigger>
        </TabsList>

        <TabsContent value="performance" className="mt-4 grid gap-4 lg:grid-cols-2">
          <div className="rounded-xl border bg-card p-4">
            <div className="mb-4 text-sm font-medium">Booking pace (bookings created per day)</div>
            <div className="h-72">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={pace}>
                  <CartesianGrid strokeDasharray="3 3" className="stroke-muted" />
                  <XAxis dataKey="date" tick={{ fontSize: 11 }} tickFormatter={(v: string) => v.slice(5)} />
                  <YAxis tick={{ fontSize: 11 }} allowDecimals={false} />
                  <RTooltip />
                  <Line type="monotone" dataKey="bookings" stroke="hsl(var(--primary))" strokeWidth={2} dot={false} />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </div>
          <div className="rounded-xl border bg-card p-4">
            <div className="mb-4 text-sm font-medium">Net revenue by channel</div>
            <div className="h-72">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={channels.map((c) => ({ name: c.name, net: c.net, commission: c.commission }))}>
                  <CartesianGrid strokeDasharray="3 3" className="stroke-muted" />
                  <XAxis dataKey="name" tick={{ fontSize: 11 }} />
                  <YAxis tick={{ fontSize: 11 }} />
                  <RTooltip formatter={(v: any) => inr(Number(v))} />
                  <Bar dataKey="net" fill="hsl(var(--primary))" radius={[4, 4, 0, 0]} />
                  <Bar dataKey="commission" fill="hsl(var(--muted-foreground))" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        </TabsContent>

        <TabsContent value="channels" className="mt-4">
          <div className="rounded-xl border bg-card overflow-x-auto">
            <Table>
              <TableHeader><TableRow>
                <TableHead>Channel</TableHead><TableHead>Provider</TableHead>
                <TableHead className="text-right">Bookings</TableHead>
                <TableHead className="text-right">Cancel %</TableHead>
                <TableHead className="text-right">Room nights</TableHead>
                <TableHead className="text-right">Gross</TableHead>
                <TableHead className="text-right">Commission</TableHead>
                <TableHead className="text-right">Net</TableHead>
                <TableHead className="text-right">ADR</TableHead>
              </TableRow></TableHeader>
              <TableBody>
                {channels.map((c) => (
                  <TableRow key={c.connection_id}>
                    <TableCell className="font-medium">{c.name}</TableCell>
                    <TableCell className="text-sm text-muted-foreground">{c.provider}</TableCell>
                    <TableCell className="text-right">{c.bookings}</TableCell>
                    <TableCell className="text-right">{c.cancellation_rate}%</TableCell>
                    <TableCell className="text-right">{c.room_nights}</TableCell>
                    <TableCell className="text-right">{inr(c.gross)}</TableCell>
                    <TableCell className="text-right">{inr(c.commission)} <span className="text-xs text-muted-foreground">({c.commission_pct}%)</span></TableCell>
                    <TableCell className="text-right font-medium">{inr(c.net)}</TableCell>
                    <TableCell className="text-right">{inr(c.adr)}</TableCell>
                  </TableRow>
                ))}
                {channels.length === 0 && (
                  <TableRow><TableCell colSpan={9} className="py-8 text-center text-sm text-muted-foreground">
                    No channel data yet — connect a channel and import bookings.
                  </TableCell></TableRow>
                )}
              </TableBody>
            </Table>
          </div>
        </TabsContent>

        <TabsContent value="ai" className="mt-4">
          <div className="rounded-xl border bg-card p-4">
            <div className="flex items-center justify-between gap-3">
              <div className="text-sm font-medium">Plain-language channel analysis</div>
              <Button onClick={() => insightsMut.mutate()} disabled={insightsMut.isPending}>
                <Sparkles className={cn("mr-2 h-4 w-4", insightsMut.isPending && "animate-pulse")} />
                {insightsMut.isPending ? "Analysing…" : "Generate insights"}
              </Button>
            </div>
            {insightsMut.data?.summary && (
              <p className="mt-4 text-sm text-muted-foreground">{insightsMut.data.summary}</p>
            )}
            <div className="mt-4 grid gap-3 md:grid-cols-2">
              {(insightsMut.data?.insights ?? []).map((i: any, idx: number) => (
                <div key={idx} className="rounded-lg border p-3">
                  <div className="flex items-center gap-2">
                    <span className="font-medium text-sm">{i.title}</span>
                    <Badge variant="secondary" className={i.severity === "critical" ? "bg-destructive/15 text-destructive" : i.severity === "warn" ? "bg-amber-500/15 text-amber-600" : ""}>
                      {i.category}
                    </Badge>
                  </div>
                  <div className="mt-1 text-sm text-muted-foreground">{i.body}</div>
                </div>
              ))}
            </div>
            {!insightsMut.data && !insightsMut.isPending && (
              <div className="mt-4 text-sm text-muted-foreground">
                Generate an analysis of channel health, mapping gaps, pricing and revenue mix.
              </div>
            )}
          </div>
        </TabsContent>

        <TabsContent value="parity" className="mt-4">
          <ParityPanel />
        </TabsContent>

        <TabsContent value="alerts" className="mt-4">
          <div className="rounded-xl border bg-card p-4">
            <div className="flex items-center gap-2 border-b pb-3">
              <Bell className="h-4 w-4 text-muted-foreground" />
              <div className="text-sm font-medium">Notify me about</div>
            </div>
            <div className="divide-y">
              {ALERTS.map((a) => (
                <label key={a.key} className="flex items-start justify-between gap-4 py-3">
                  <span>
                    <span className="block text-sm font-medium">{a.label}</span>
                    <span className="block text-xs text-muted-foreground">{a.help}</span>
                  </span>
                  <Switch
                    checked={prefs[a.key] ?? true}
                    onCheckedChange={(v) => setPrefs((p) => ({ ...p, [a.key]: v }))}
                  />
                </label>
              ))}
            </div>
            <div className="mt-4 flex justify-end">
              <Button onClick={() => saveMut.mutate(prefs)} disabled={saveMut.isPending || prefsQ.isLoading}>
                {saveMut.isPending ? "Saving…" : "Save preferences"}
              </Button>
            </div>
          </div>
        </TabsContent>
      </Tabs>
    </div>
  );
}

function Kpi({ label, value, icon: Icon, tone }: { label: string; value: string; icon: any; tone?: string }) {
  return (
    <div className="rounded-xl border bg-card p-4">
      <div className="flex items-center justify-between">
        <span className="text-xs uppercase tracking-wide text-muted-foreground">{label}</span>
        <Icon className={cn("h-4 w-4 text-muted-foreground", tone)} />
      </div>
      <div className="mt-2 font-display text-xl font-semibold">{value}</div>
    </div>
  );
}

function ParityPanel() {
  const load = useServerFn(listRateParity);
  const run = useServerFn(runRateParityNow);
  const qc = useQueryClient();
  const [days, setDays] = useState(7);
  const q = useQuery({ queryKey: ["ota-parity", days], queryFn: () => load({ data: { days } }), refetchInterval: 60_000 });
  const mut = useMutation({
    mutationFn: () => run({}),
    onSuccess: (r: any) => { toast.success(`Parity checked across ${r?.channels ?? 0} channel(s)`); qc.invalidateQueries({ queryKey: ["ota-parity"] }); },
    onError: (e: any) => toast.error(e.message),
  });
  const d: any = q.data;

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-3">
        <Select value={String(days)} onValueChange={(v) => setDays(Number(v))}>
          <SelectTrigger className="w-[150px]"><SelectValue /></SelectTrigger>
          <SelectContent>{[1, 7, 14, 30].map((n) => <SelectItem key={n} value={String(n)}>Last {n} day{n > 1 ? "s" : ""}</SelectItem>)}</SelectContent>
        </Select>
        <span className="text-xs text-muted-foreground">
          {d ? `${d.checked} rate points checked · last run ${d.lastCheckedAt ? new Date(d.lastCheckedAt).toLocaleString("en-IN") : "never"}` : "loading…"}
        </span>
        <Button className="ml-auto" size="sm" disabled={mut.isPending} onClick={() => mut.mutate()}>
          <Scale className={cn("mr-1.5 h-4 w-4", mut.isPending && "animate-pulse")} /> Check parity now
        </Button>
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        <div className="rounded-xl border bg-card p-4">
          <div className="text-xs uppercase tracking-wide text-muted-foreground">Parity score</div>
          <div className={cn("mt-2 font-display text-2xl font-semibold", (d?.parity_pct ?? 100) < 95 && "text-destructive")}>{d?.parity_pct ?? 100}%</div>
        </div>
        <div className="rounded-xl border bg-card p-4">
          <div className="text-xs uppercase tracking-wide text-muted-foreground">Mismatches</div>
          <div className="mt-2 font-display text-2xl font-semibold">{d?.mismatches ?? 0}</div>
        </div>
        <div className="rounded-xl border bg-card p-4">
          <div className="text-xs uppercase tracking-wide text-muted-foreground">Points checked</div>
          <div className="mt-2 font-display text-2xl font-semibold">{d?.checked ?? 0}</div>
        </div>
      </div>

      <div className="overflow-x-auto rounded-xl border bg-card">
        <Table>
          <TableHeader><TableRow>
            <TableHead>Channel</TableHead><TableHead>Date</TableHead><TableHead>Room type</TableHead>
            <TableHead className="text-right">Published</TableHead><TableHead className="text-right">Displayed</TableHead>
            <TableHead className="text-right">Delta</TableHead><TableHead>Issue</TableHead>
          </TableRow></TableHeader>
          <TableBody>
            {(d?.rows ?? []).map((r: any) => (
              <TableRow key={r.id}>
                <TableCell className="text-sm">{r.ota_connections?.label ?? "—"}</TableCell>
                <TableCell className="text-xs">{r.for_date}</TableCell>
                <TableCell className="text-sm">{r.room_types?.name ?? r.external_room_code}</TableCell>
                <TableCell className="text-right text-sm">₹{Number(r.published_price).toLocaleString("en-IN")}</TableCell>
                <TableCell className="text-right text-sm font-medium">{r.channel_price == null ? "—" : `₹${Number(r.channel_price).toLocaleString("en-IN")}`}</TableCell>
                <TableCell className={cn("text-right text-sm", Number(r.delta_pct) < 0 ? "text-destructive" : "text-amber-600")}>{Number(r.delta_pct)}%</TableCell>
                <TableCell className="text-xs text-muted-foreground">{r.note}</TableCell>
              </TableRow>
            ))}
            {(d?.rows ?? []).length === 0 && (
              <TableRow><TableCell colSpan={7} className="py-8 text-center text-sm text-muted-foreground">
                No parity mismatches recorded. Channels are showing the published rates.
              </TableCell></TableRow>
            )}
          </TableBody>
        </Table>
      </div>

      {(d?.byChannel ?? []).length > 0 && (
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {d.byChannel.map((c: any) => (
            <div key={c.connection_id} className="rounded-xl border bg-card p-4">
              <div className="font-medium">{c.name}</div>
              <div className="text-xs text-muted-foreground">{c.mismatches} of {c.checked} points out of parity</div>
              {c.worst !== 0 && <div className="mt-1 text-xs text-destructive">Worst drift {c.worst}%</div>}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
