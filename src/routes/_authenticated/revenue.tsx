import { createFileRoute, Outlet, useRouterState } from "@tanstack/react-router";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { useState } from "react";
import { toast } from "sonner";
import {
  revenueDashboard, listRevenueSettings, saveRevenueSetting,
  generateRecommendations, listRecommendations, decideRecommendation, revenueAiAdvice,
} from "@/lib/revenue.functions";
import { PageHeader } from "@/components/page-header";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Switch } from "@/components/ui/switch";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Sparkles, TrendingUp, RefreshCw, Check, X } from "lucide-react";
import { AreaChart, Area, BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid } from "recharts";

export const Route = createFileRoute("/_authenticated/revenue")({
  head: () => ({
    meta: [
      { title: "Revenue management — AI Hotel OS" },
      { name: "description", content: "ADR, RevPAR, occupancy, booking pace and channel mix with AI pricing recommendations that publish straight to your connected OTA channels." },
      { property: "og:title", content: "Revenue management — AI Hotel OS" },
      { property: "og:description", content: "Dynamic pricing, forecasting and channel-mix analytics for your hotel." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: RevenueRouteShell,
});

function RevenueRouteShell() {
  const pathname = useRouterState({ select: (s) => s.location.pathname }).replace(/\/+$/, "") || "/";
  if (pathname !== "/revenue") return <Outlet />;
  return <RevenuePage />;
}

const inr = (n: number) => `₹${Math.round(n).toLocaleString("en-IN")}`;

function RevenuePage() {
  const dash = useServerFn(revenueDashboard);
  const [days, setDays] = useState(30);
  const { data, isLoading } = useQuery({ queryKey: ["revenue-dash", days], queryFn: () => dash({ data: { days } }) });

  return (
    <div>
      <PageHeader
        title="Revenue management"
        description="Live performance, demand forecast and dynamic pricing across every channel."
        actions={
          <div className="flex gap-2">
            {[7, 30, 90].map((d) => (
              <Button key={d} size="sm" variant={days === d ? "default" : "outline"} onClick={() => setDays(d)}>{d}d</Button>
            ))}
          </div>
        }
      />

      {isLoading && <div className="rounded-xl border bg-card p-6 text-sm text-muted-foreground">Loading performance…</div>}

      {data && (
        <>
          <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
            <Kpi label="Revenue" value={inr(data.kpis.revenue)} sub={`${data.kpis.roomNights} room nights`} />
            <Kpi label="ADR" value={inr(data.kpis.adr)} sub="average daily rate" />
            <Kpi label="RevPAR" value={inr(data.kpis.revpar)} sub={`${data.sellable} sellable rooms`} />
            <Kpi label="Occupancy" value={`${data.kpis.occupancy}%`} sub={`pace ${data.kpis.pace.delta >= 0 ? "+" : ""}${data.kpis.pace.delta} vs last week`} />
            <Kpi label="Direct share" value={`${data.kpis.directShare}%`} sub="of revenue booked direct" />
            <Kpi label="OTA gross" value={inr(data.kpis.otaGross)} sub="channel bookings" />
            <Kpi label="Commission" value={inr(data.kpis.commission)} sub="paid to channels" />
            <Kpi label="Bookings made" value={`${data.kpis.pace.last7}`} sub={`vs ${data.kpis.pace.prev7} previous 7 days`} />
          </div>

          <Tabs defaultValue="performance" className="mt-6">
            <TabsList className="flex-wrap">
              <TabsTrigger value="performance">Performance</TabsTrigger>
              <TabsTrigger value="forecast">Forecast</TabsTrigger>
              <TabsTrigger value="pricing">Pricing engine</TabsTrigger>
              <TabsTrigger value="rules">Auto-pricing rules</TabsTrigger>
              <TabsTrigger value="ai">AI advisor</TabsTrigger>
            </TabsList>

            <TabsContent value="performance" className="space-y-4">
              <Panel title="Revenue trend">
                <ResponsiveContainer width="100%" height={260}>
                  <AreaChart data={data.trend}>
                    <CartesianGrid strokeDasharray="3 3" className="stroke-border" />
                    <XAxis dataKey="date" tick={{ fontSize: 11 }} />
                    <YAxis tick={{ fontSize: 11 }} />
                    <Tooltip formatter={(v: any) => inr(Number(v))} />
                    <Area type="monotone" dataKey="revenue" stroke="hsl(var(--primary))" fill="hsl(var(--primary) / 0.2)" />
                  </AreaChart>
                </ResponsiveContainer>
              </Panel>
              <Panel title="Channel mix">
                <div className="overflow-x-auto">
                  <Table>
                    <TableHeader><TableRow>
                      <TableHead>Channel</TableHead><TableHead>Bookings</TableHead>
                      <TableHead>Room nights</TableHead><TableHead>Revenue</TableHead><TableHead>ADR</TableHead>
                    </TableRow></TableHeader>
                    <TableBody>
                      {data.byChannel.map((c) => (
                        <TableRow key={c.channel}>
                          <TableCell className="font-medium">{c.channel}</TableCell>
                          <TableCell>{c.bookings}</TableCell>
                          <TableCell>{c.nights}</TableCell>
                          <TableCell>{inr(c.revenue)}</TableCell>
                          <TableCell>{inr(c.nights ? c.revenue / c.nights : 0)}</TableCell>
                        </TableRow>
                      ))}
                      {data.byChannel.length === 0 && (
                        <TableRow><TableCell colSpan={5} className="text-muted-foreground">No bookings in this window yet.</TableCell></TableRow>
                      )}
                    </TableBody>
                  </Table>
                </div>
              </Panel>
            </TabsContent>

            <TabsContent value="forecast">
              <Panel title="On-the-books occupancy — next 30 nights">
                <ResponsiveContainer width="100%" height={280}>
                  <BarChart data={data.forecast}>
                    <CartesianGrid strokeDasharray="3 3" className="stroke-border" />
                    <XAxis dataKey="date" tick={{ fontSize: 10 }} />
                    <YAxis tick={{ fontSize: 11 }} unit="%" />
                    <Tooltip formatter={(v: any, n: any) => (n === "occupancy" ? `${Number(v).toFixed(0)}%` : inr(Number(v)))} />
                    <Bar dataKey="occupancy" fill="hsl(var(--primary))" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </Panel>
            </TabsContent>

            <TabsContent value="pricing"><PricingEngine /></TabsContent>
            <TabsContent value="rules"><AutoPricingRules /></TabsContent>
            <TabsContent value="ai"><AiAdvisor /></TabsContent>
          </Tabs>
        </>
      )}
    </div>
  );
}

function Kpi({ label, value, sub }: { label: string; value: string; sub: string }) {
  return (
    <div className="rounded-xl border bg-card p-4">
      <div className="text-xs uppercase tracking-wide text-muted-foreground">{label}</div>
      <div className="mt-1 font-display text-2xl font-semibold">{value}</div>
      <div className="text-xs text-muted-foreground">{sub}</div>
    </div>
  );
}

function Panel({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="rounded-xl border bg-card p-4">
      <h3 className="mb-3 font-display font-semibold">{title}</h3>
      {children}
    </div>
  );
}

function PricingEngine() {
  const qc = useQueryClient();
  const gen = useServerFn(generateRecommendations);
  const list = useServerFn(listRecommendations);
  const decide = useServerFn(decideRecommendation);
  const { data, isLoading } = useQuery({ queryKey: ["rev-recs"], queryFn: () => list({ data: { status: "pending" } }) });

  const genMut = useMutation({
    mutationFn: () => gen({ data: { days: 30 } }),
    onSuccess: (r: any) => {
      toast.success(`${r.generated} recommendation(s) ready${r.autoPublished ? `, ${r.autoPublished} auto-published to channels` : ""}`);
      qc.invalidateQueries({ queryKey: ["rev-recs"] });
    },
    onError: (e: any) => toast.error(e.message),
  });
  const decideMut = useMutation({
    mutationFn: (v: { id: string; action: "apply" | "dismiss" }) => decide({ data: v }),
    onSuccess: (_d, v) => {
      toast.success(v.action === "apply" ? "Price applied and pushed to connected channels" : "Recommendation dismissed");
      qc.invalidateQueries({ queryKey: ["rev-recs"] });
    },
    onError: (e: any) => toast.error(e.message),
  });

  return (
    <Panel title="Pricing recommendations">
      <div className="mb-3 flex flex-wrap items-center gap-2">
        <Button size="sm" onClick={() => genMut.mutate()} disabled={genMut.isPending}>
          <RefreshCw className="mr-2 h-4 w-4" />{genMut.isPending ? "Analysing demand…" : "Recalculate next 30 nights"}
        </Button>
        <span className="text-xs text-muted-foreground">Applying a price writes a dated rate rule and pushes it to every connected channel.</span>
      </div>
      {isLoading && <p className="text-sm text-muted-foreground">Loading…</p>}
      <div className="overflow-x-auto">
        <Table>
          <TableHeader><TableRow>
            <TableHead>Date</TableHead><TableHead>Room type</TableHead><TableHead>Occ.</TableHead>
            <TableHead>Now</TableHead><TableHead>Suggested</TableHead><TableHead>Why</TableHead><TableHead />
          </TableRow></TableHeader>
          <TableBody>
            {(data ?? []).map((r: any) => {
              const up = Number(r.recommended_price) > Number(r.current_price);
              return (
                <TableRow key={r.id}>
                  <TableCell className="whitespace-nowrap">{r.for_date}</TableCell>
                  <TableCell>{r.room_types?.name ?? "—"}</TableCell>
                  <TableCell>{Number(r.occupancy_pct).toFixed(0)}%</TableCell>
                  <TableCell>{inr(Number(r.current_price))}</TableCell>
                  <TableCell>
                    <Badge className={up ? "bg-success/15 text-success" : "bg-warning/20 text-warning-foreground"}>
                      {up ? "▲" : "▼"} {inr(Number(r.recommended_price))}
                    </Badge>
                  </TableCell>
                  <TableCell className="max-w-[420px] text-xs text-muted-foreground">{r.reason}</TableCell>
                  <TableCell className="whitespace-nowrap">
                    <Button size="sm" variant="outline" className="mr-1" onClick={() => decideMut.mutate({ id: r.id, action: "apply" })} disabled={decideMut.isPending}>
                      <Check className="h-3.5 w-3.5" />
                    </Button>
                    <Button size="sm" variant="ghost" onClick={() => decideMut.mutate({ id: r.id, action: "dismiss" })} disabled={decideMut.isPending}>
                      <X className="h-3.5 w-3.5" />
                    </Button>
                  </TableCell>
                </TableRow>
              );
            })}
            {!isLoading && (data ?? []).length === 0 && (
              <TableRow><TableCell colSpan={7} className="text-muted-foreground">No open recommendations — run a recalculation.</TableCell></TableRow>
            )}
          </TableBody>
        </Table>
      </div>
    </Panel>
  );
}

function AutoPricingRules() {
  const qc = useQueryClient();
  const list = useServerFn(listRevenueSettings);
  const save = useServerFn(saveRevenueSetting);
  const { data } = useQuery({ queryKey: ["rev-settings"], queryFn: () => list() });
  const mut = useMutation({
    mutationFn: (v: any) => save({ data: v }),
    onSuccess: () => { toast.success("Pricing rules saved"); qc.invalidateQueries({ queryKey: ["rev-settings"] }); },
    onError: (e: any) => toast.error(e.message),
  });

  return (
    <div className="grid gap-4">
      {(data ?? []).map((s: any) => <RuleCard key={s.room_type_id} s={s} onSave={(v) => mut.mutate(v)} saving={mut.isPending} />)}
      {(data ?? []).length === 0 && <Panel title="Auto-pricing"><p className="text-sm text-muted-foreground">Add room types first.</p></Panel>}
    </div>
  );
}

function RuleCard({ s, onSave, saving }: { s: any; onSave: (v: any) => void; saving: boolean }) {
  const [min_price, setMin] = useState(String(s.min_price));
  const [max_price, setMax] = useState(String(s.max_price));
  const [target_occupancy, setTarget] = useState(String(s.target_occupancy));
  const [aggressiveness, setAgg] = useState(String(s.aggressiveness));
  const [auto_publish, setAuto] = useState(Boolean(s.auto_publish));
  const [enabled, setEnabled] = useState(Boolean(s.enabled));

  return (
    <div className="rounded-xl border bg-card p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h3 className="font-display font-semibold">{s.name}</h3>
          <p className="text-xs text-muted-foreground">Base {inr(s.base_price)} · sleeps {s.capacity}</p>
        </div>
        <div className="flex items-center gap-4">
          <label className="flex items-center gap-2 text-xs"><Switch checked={enabled} onCheckedChange={setEnabled} /> Engine on</label>
          <label className="flex items-center gap-2 text-xs"><Switch checked={auto_publish} onCheckedChange={setAuto} /> Auto-publish</label>
        </div>
      </div>
      <div className="mt-3 grid gap-3 sm:grid-cols-4">
        <div><Label className="text-xs">Floor price</Label><Input type="number" min="0" value={min_price} onChange={(e) => setMin(e.target.value)} /></div>
        <div><Label className="text-xs">Ceiling price</Label><Input type="number" min="0" value={max_price} onChange={(e) => setMax(e.target.value)} /></div>
        <div><Label className="text-xs">Target occupancy %</Label><Input type="number" min="10" max="100" value={target_occupancy} onChange={(e) => setTarget(e.target.value)} /></div>
        <div><Label className="text-xs">Aggressiveness (0.2–3)</Label><Input type="number" step="0.1" min="0.2" max="3" value={aggressiveness} onChange={(e) => setAgg(e.target.value)} /></div>
      </div>
      <div className="mt-3">
        <Button size="sm" disabled={saving} onClick={() =>
          onSave({
            room_type_id: s.room_type_id,
            min_price: Number(min_price), max_price: Number(max_price),
            target_occupancy: Number(target_occupancy), aggressiveness: Number(aggressiveness),
            auto_publish, enabled,
          })
        }>Save rules</Button>
      </div>
    </div>
  );
}

function AiAdvisor() {
  const advise = useServerFn(revenueAiAdvice);
  const mut = useMutation({ mutationFn: () => advise({}), onError: (e: any) => toast.error(e.message) });
  return (
    <Panel title="AI revenue advisor">
      <Button size="sm" onClick={() => mut.mutate()} disabled={mut.isPending}>
        <Sparkles className="mr-2 h-4 w-4" />{mut.isPending ? "Thinking…" : "Analyse my revenue"}
      </Button>
      {mut.data && (
        <div className="mt-4 space-y-3">
          {mut.data.summary && <p className="text-sm">{mut.data.summary}</p>}
          {mut.data.insights.map((i: any, idx: number) => (
            <div key={idx} className="rounded-lg border p-3">
              <div className="flex items-center gap-2">
                <TrendingUp className="h-4 w-4 text-primary" />
                <span className="font-medium">{i.title}</span>
                <Badge variant="secondary" className="capitalize">{i.category}</Badge>
              </div>
              <p className="mt-1 text-sm text-muted-foreground">{i.body}</p>
            </div>
          ))}
        </div>
      )}
    </Panel>
  );
}
