import { createFileRoute, type ErrorComponentProps } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { useMemo, useState } from "react";
import { toast } from "sonner";
import {
  getMarketIntel, scanCityEvents, upsertMarketEvent, setMarketEventStatus,
  deleteMarketEvent, saveMarketSettings, applyEventPricing,
} from "@/lib/market.functions";
import { PageHeader } from "@/components/page-header";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { Checkbox } from "@/components/ui/checkbox";
import { Slider } from "@/components/ui/slider";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle,
} from "@/components/ui/dialog";
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "@/components/ui/select";
import {
  Radar, Sparkles, TrendingUp, Plus, Trash2, Check, X, Rocket, MapPin, Activity, ShieldCheck, Info,
} from "lucide-react";

export const Route = createFileRoute("/_authenticated/market")({
  head: () => ({
    meta: [
      { title: "Market intelligence — AI Hotel OS" },
      { name: "description", content: "Track upcoming city events, see your occupancy gap and revenue uplift, and push event-based pricing to every connected channel in one click." },
      { property: "og:title", content: "Market intelligence — AI Hotel OS" },
      { property: "og:description", content: "City event demand, occupancy gaps and one-click event pricing for your hotel." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: MarketPage,
  errorComponent: MarketError,
});

const CATEGORIES = [
  "concert", "sports", "conference", "exhibition", "festival",
  "wedding_season", "religious", "political", "public_holiday", "other",
] as const;

const MARKET_SOURCES = [
  ["BookMyShow", "https://in.bookmyshow.com/events"],
  ["District by Zomato", "https://www.district.in/events"],
  ["AllEvents.in", "https://allevents.in"],
  ["Townscript", "https://www.townscript.com"],
  ["Insider.in", "https://insider.in"],
  ["MeraEvents", "https://www.meraevents.com"],
  ["10Times", "https://10times.com"],
  ["Meetup", "https://www.meetup.com/find"],
  ["Cvent", "https://www.cvent.com/en/events"],
  ["Eventbrite", "https://www.eventbrite.com/d/india--events"],
] as const;

const inr = (n: number) => `₹${Math.round(n).toLocaleString("en-IN")}`;

const DEMAND_TONE: Record<string, string> = {
  extreme: "bg-red-500/10 text-red-600 border-red-500/30",
  high: "bg-amber-500/10 text-amber-700 border-amber-500/30",
  moderate: "bg-primary/10 text-primary border-primary/30",
  low: "bg-muted text-muted-foreground",
};

function Kpi({ label, value, sub }: { label: string; value: string; sub?: string }) {
  return (
    <div className="rounded-xl border bg-card p-4 shadow-sm">
      <div className="text-xs font-medium uppercase tracking-wider text-muted-foreground">{label}</div>
      <div className="mt-2 font-display text-2xl font-semibold">{value}</div>
      {sub && <div className="mt-1 text-xs text-muted-foreground">{sub}</div>}
    </div>
  );
}

function MarketPage() {
  const qc = useQueryClient();
  const fetchIntel = useServerFn(getMarketIntel);
  const scan = useServerFn(scanCityEvents);

  const { data, isLoading, isError, error, refetch } = useQuery({ queryKey: ["market-intel"], queryFn: () => fetchIntel(), retry: false });

  const [applyFor, setApplyFor] = useState<any | null>(null);
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<any | null>(null);

  const events = (data?.events ?? []).filter((e: any) => e.status !== "dismissed");
  const dismissed = (data?.events ?? []).filter((e: any) => e.status === "dismissed");

  const kpis = useMemo(() => {
    const live = events.filter((e: any) => e.daysOut >= -1);
    const high = live.filter((e: any) => ["high", "extreme"].includes(e.demand_level));
    const uplift = live.reduce((s: number, e: any) => s + Number(e.upliftPotential || 0), 0);
    const gap = live.length ? live.reduce((s: number, e: any) => s + Number(e.marketGap || 0), 0) / live.length : 0;
    return { total: live.length, high: high.length, uplift, gap: gap.toFixed(1) };
  }, [events]);

  const scanMut = useMutation({
    mutationFn: () => scan({ data: { horizonDays: 90 } }),
    onSuccess: (r: any) => {
      if (!r?.ok) {
        toast.error(r?.error ?? "Market scan could not complete");
        return;
      }
      toast.success(`${r.created ?? 0} new event(s) found from ${r.found ?? 0} researched`);
      qc.invalidateQueries({ queryKey: ["market-intel"] });
    },
    onError: (e: any) => toast.error(e?.message ?? "Scan failed"),
  });

  if (isError) {
    return <MarketDataError error={error instanceof Error ? error.message : String(error ?? "Unknown server error")} onRetry={() => refetch()} />;
  }

  return (
    <div>
      <PageHeader
        title="Market intelligence"
        description="Live booking pace, verified event signals, demand pressure and revenue actions for your market."
        actions={
          <div className="flex flex-wrap gap-2">
            <Button variant="outline" size="sm" onClick={() => { setEditing(null); setFormOpen(true); }}>
              <Plus className="mr-2 h-4 w-4" /> Add event
            </Button>
            <Button size="sm" onClick={() => scanMut.mutate()} disabled={scanMut.isPending}>
              <Radar className="mr-2 h-4 w-4" /> {scanMut.isPending ? "Researching city…" : "Scan city events"}
            </Button>
          </div>
        }
      />

      {data?.dataError && (
        <div className="mb-4 rounded-lg border border-amber-500/30 bg-amber-500/10 p-3 text-sm text-amber-800">
          Market data connection: {data.dataError}
        </div>
      )}

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <Kpi label="Upcoming events" value={String(kpis.total)} sub={`${kpis.high} high-demand`} />
        <Kpi label="Average occupancy gap" value={`${kpis.gap}%`} sub="rooms still sellable on event dates" />
        <Kpi label="Revenue uplift potential" value={inr(kpis.uplift)} sub="at suggested multipliers" />
        <Kpi label="Sellable rooms" value={String(data?.sellable ?? 0)} sub={data?.settings?.city ? `Watching ${data.settings.city}` : "Set your city in settings"} />
      </div>

      <Tabs defaultValue="events" className="mt-6">
        <TabsList className="flex-wrap">
          <TabsTrigger value="events">Events</TabsTrigger>
          <TabsTrigger value="pulse">Market pulse</TabsTrigger>
          <TabsTrigger value="scans">Scan history</TabsTrigger>
          <TabsTrigger value="settings">Settings</TabsTrigger>
        </TabsList>

        <TabsContent value="events" className="space-y-4">
          {isLoading && <div className="rounded-xl border bg-card p-6 text-sm text-muted-foreground">Loading market intel…</div>}
          {!isLoading && events.length === 0 && (
            <div className="rounded-xl border bg-card p-8 text-center shadow-sm">
              <div className="mx-auto mb-3 flex h-10 w-10 items-center justify-center rounded-full bg-primary/10 text-primary">
                <Radar className="h-5 w-5" />
              </div>
              <h3 className="font-display text-base font-semibold">Insufficient External Market Data</h3>
              <p className="mx-auto mt-2 max-w-md text-sm text-muted-foreground">
                External event feeds have not ingested city signals yet. Run a city scan or manually record upcoming local conferences, festivals, and wedding dates to activate dynamic revenue uplift calculations.
              </p>
              <div className="mt-4 flex flex-wrap justify-center gap-2 text-xs">
                <span className="rounded-md border bg-muted/50 px-2.5 py-1 text-muted-foreground">
                  Local Inventory: {data?.sellable ?? 0} keys sellable
                </span>
                <span className="rounded-md border bg-muted/50 px-2.5 py-1 text-muted-foreground">
                  Target City: {data?.settings?.city || "Not configured"}
                </span>
                <span className="rounded-md border bg-amber-500/10 px-2.5 py-1 font-medium text-amber-700 border-amber-500/20">
                  Data Status: Insufficient external data
                </span>
              </div>
              <div className="mt-6 flex justify-center gap-3">
                <Button size="sm" onClick={() => { setEditing(null); setFormOpen(true); }}>
                  <Plus className="mr-2 h-4 w-4" /> Add local event
                </Button>
                <Button variant="outline" size="sm" onClick={() => scanMut.mutate()} disabled={scanMut.isPending}>
                  <Radar className="mr-2 h-4 w-4" /> {scanMut.isPending ? "Researching…" : "Scan city"}
                </Button>
              </div>
            </div>
          )}
          <div className="grid gap-4 lg:grid-cols-2">
            {events.map((e: any) => (
              <EventCard
                key={e.id}
                event={e}
                onApply={() => setApplyFor(e)}
                onEdit={() => { setEditing(e); setFormOpen(true); }}
              />
            ))}
          </div>
          {dismissed.length > 0 && (
            <details className="rounded-xl border bg-card p-4">
              <summary className="cursor-pointer text-sm font-medium">Dismissed events ({dismissed.length})</summary>
              <div className="mt-3 grid gap-3 lg:grid-cols-2">
                {dismissed.map((e: any) => (
                  <EventCard key={e.id} event={e} onApply={() => setApplyFor(e)} onEdit={() => { setEditing(e); setFormOpen(true); }} />
                ))}
              </div>
            </details>
          )}
        </TabsContent>

        <TabsContent value="pulse" className="space-y-4">
          <MarketPulse analytics={data?.analytics} settings={data?.settings} />
        </TabsContent>

        <TabsContent value="scans">
          <div className="rounded-xl border bg-card p-5">
            {(data?.scans ?? []).length === 0 ? (
              <p className="py-6 text-center text-sm text-muted-foreground">No scans yet.</p>
            ) : (
              <div className="divide-y">
                {(data?.scans ?? []).map((s: any) => (
                  <div key={s.id} className="flex flex-wrap items-center justify-between gap-2 py-3 text-sm">
                    <div>
                      <div className="font-medium">{s.city}</div>
                      <div className="text-xs text-muted-foreground">
                        {new Date(s.created_at).toLocaleString("en-IN")} · {s.model ?? "—"}
                      </div>
                    </div>
                    <div className="text-xs text-muted-foreground">
                      {s.status === "failed" ? (
                        <span className="text-red-600">Failed — {s.error}</span>
                      ) : (
                        <>{s.events_new} new / {s.events_found} found</>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </TabsContent>

        <TabsContent value="settings">
          <div className="mb-4 rounded-xl border bg-card p-5">
            <div className="flex items-center gap-2 font-medium"><ShieldCheck className="h-4 w-4 text-primary" /> Sources checked on every scan</div>
            <p className="mt-1 text-sm text-muted-foreground">The scanner checks all 10 public event platforms each time and keeps the supporting listing link when one is available.</p>
            <div className="mt-3 flex flex-wrap gap-2">
              {MARKET_SOURCES.map(([name, url]) => <a key={name} href={url} target="_blank" rel="noreferrer" className="rounded-full border px-3 py-1 text-xs hover:bg-muted">{name}</a>)}
            </div>
          </div>
          <SettingsPanel settings={data?.settings ?? null} />
        </TabsContent>
      </Tabs>

      <ApplyPricingDialog
        event={applyFor}
        roomTypes={data?.roomTypes ?? []}
        onClose={() => setApplyFor(null)}
      />
      <EventFormDialog
        open={formOpen}
        event={editing}
        defaultCity={data?.settings?.city ?? ""}
        onClose={() => { setFormOpen(false); setEditing(null); }}
      />
    </div>
  );
}

function MarketDataError({ onRetry, error }: { onRetry: () => void; error?: string }) {
  return (
    <div className="rounded-xl border bg-card p-8 text-center shadow-sm">
      <Activity className="mx-auto mb-3 h-7 w-7 text-amber-600" />
      <h2 className="font-display text-lg font-semibold">Market data is temporarily unavailable</h2>
      <p className="mx-auto mt-2 max-w-lg text-sm text-muted-foreground">The market request failed. The detail below identifies the failing service or permission.</p>
      {error && <p className="mx-auto mt-3 max-w-2xl break-words rounded-md bg-muted p-3 text-left font-mono text-xs">{error.slice(0, 400)}</p>}
      <Button className="mt-5" onClick={onRetry}>Retry market data</Button>
    </div>
  );
}

function MarketError({ reset, error }: ErrorComponentProps) {
  const errorMsg = error instanceof Error ? error.message : String(error ?? "Unknown Market Intelligence route error");
  return <MarketDataError onRetry={reset} error={errorMsg} />;
}

function EventCard({ event: e, onApply, onEdit }: { event: any; onApply: () => void; onEdit: () => void }) {
  const qc = useQueryClient();
  const setStatus = useServerFn(setMarketEventStatus);
  const remove = useServerFn(deleteMarketEvent);
  const invalidate = () => qc.invalidateQueries({ queryKey: ["market-intel"] });

  const statusMut = useMutation({
    mutationFn: (status: "detected" | "confirmed" | "dismissed") => setStatus({ data: { id: e.id, status } }),
    onSuccess: invalidate,
    onError: (err: any) => toast.error(err?.message ?? "Could not update event"),
  });
  const deleteMut = useMutation({
    mutationFn: () => remove({ data: { id: e.id } }),
    onSuccess: () => { toast.success("Event removed"); invalidate(); },
    onError: (err: any) => toast.error(err?.message ?? "Could not delete event"),
  });

  return (
    <div className="flex h-full flex-col rounded-xl border bg-card p-5 shadow-sm transition-shadow hover:shadow-md">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="min-w-0">
          <h3 className="font-display text-base font-semibold">{e.title}</h3>
          <div className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-muted-foreground">
            <span className="capitalize">{String(e.category).replace("_", " ")}</span>
            <span>·</span>
            <span>{e.start_date}{e.end_date !== e.start_date ? ` → ${e.end_date}` : ""} ({e.nights}n)</span>
            {e.venue && (<><span>·</span><span className="inline-flex items-center gap-1"><MapPin className="h-3 w-3" />{e.venue}</span></>)}
          </div>
        </div>
        <div className="flex flex-col items-end gap-1">
          <Badge variant="outline" className={DEMAND_TONE[e.demand_level] ?? DEMAND_TONE.low}>
            {e.demand_level} · impact {e.impact_score}
          </Badge>
          <span className="inline-flex items-center gap-1 text-[10px] text-muted-foreground"><ShieldCheck className="h-3 w-3" /> {e.confidence}</span>
          <span className="text-[11px] uppercase tracking-wider text-muted-foreground">{e.status}</span>
        </div>
      </div>

      {e.summary && <p className="mt-3 text-sm leading-relaxed text-muted-foreground">{e.summary}</p>}

      <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
        <div><div className="text-xs text-muted-foreground">On-books occupancy</div><div className="font-medium">{e.avgOccupancy}%</div></div>
        <div><div className="text-xs text-muted-foreground">Market gap</div><div className="font-medium">{e.marketGap}%</div></div>
        <div><div className="text-xs text-muted-foreground">Suggested rate</div><div className="font-medium">×{e.suggested_multiplier}</div></div>
        <div><div className="text-xs text-muted-foreground">Uplift potential</div><div className="font-medium">{inr(e.upliftPotential)}</div></div>
      </div>

      {e.source_name && (
        <div className="mt-3 text-xs text-muted-foreground">
          Source: {e.source_url ? (
            <a href={e.source_url} target="_blank" rel="noreferrer" className="underline">{e.source_name}</a>
          ) : e.source_name}
          {e.expected_attendance ? ` · ~${Number(e.expected_attendance).toLocaleString("en-IN")} attendees` : ""}
        </div>
      )}

      <div className="mt-auto flex flex-wrap items-center gap-2 pt-4">
        <Button size="sm" onClick={onApply}><Rocket className="mr-2 h-4 w-4" /> Apply pricing</Button>
        {e.status !== "confirmed" && (
          <Button size="sm" variant="outline" onClick={() => statusMut.mutate("confirmed")} disabled={statusMut.isPending}>
            <Check className="mr-2 h-4 w-4" /> Confirm
          </Button>
        )}
        {e.status !== "dismissed" && (
          <Button size="sm" variant="outline" onClick={() => statusMut.mutate("dismissed")} disabled={statusMut.isPending}>
            <X className="mr-2 h-4 w-4" /> Dismiss
          </Button>
        )}
        <Button size="sm" variant="ghost" className="ml-auto" onClick={onEdit}>Edit</Button>
        <Button size="sm" variant="ghost" className="text-destructive" onClick={() => deleteMut.mutate()} disabled={deleteMut.isPending}>
          <Trash2 className="h-4 w-4" />
        </Button>
      </div>
    </div>
  );
}

function MarketPulse({ analytics, settings }: { analytics: any; settings: any }) {
  if (!analytics) return <div className="rounded-xl border bg-card p-6 text-sm text-muted-foreground">Loading market pulse…</div>;
  const pulseLabel = analytics.marketPulse === "high-pressure" ? "High demand pressure" : analytics.marketPulse === "building" ? "Demand building" : "Open demand window";
  const pulseTone = analytics.marketPulse === "high-pressure" ? "text-red-600" : analytics.marketPulse === "building" ? "text-amber-700" : "text-emerald-700";
  return (
    <>
      <div className="rounded-xl border bg-card p-5 shadow-sm">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <div className="flex items-center gap-2 text-sm font-semibold"><Activity className="h-4 w-4 text-primary" /> Market pulse</div>
            <div className={`mt-2 font-display text-2xl font-semibold ${pulseTone}`}>{pulseLabel}</div>
            <p className="mt-1 text-sm text-muted-foreground">Derived from live on-books reservations and tracked event signals for {settings?.city || "your configured city"}.</p>
          </div>
          <Badge variant="outline">As of {new Date(analytics.asOf).toLocaleString("en-IN")}</Badge>
        </div>
      </div>
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <Kpi label="Today on-books" value={`${analytics.todayOccupancy}%`} sub="reservation-derived occupancy" />
        <Kpi label="Next 7 days" value={`${analytics.next7Occupancy}%`} sub={`${analytics.occupancyDelta >= 0 ? "+" : ""}${analytics.occupancyDelta} pts vs next 30 days`} />
        <Kpi label="Event nights / 30d" value={String(analytics.next30EventNights)} sub={`${analytics.highDemandEvents} high-demand tracked events`} />
        <Kpi label="Source coverage" value={`${analytics.sourceBackedEvents}/${analytics.totalTrackedEvents}`} sub="events with source + attendance" />
      </div>
      <div className="grid gap-4 lg:grid-cols-2">
        <div className="rounded-xl border bg-card p-5">
          <h3 className="font-semibold">Commercial readout</h3>
          <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
            {analytics.marketPulse === "high-pressure"
              ? "Protect rate and inventory on compressed dates. Review minimum-stay rules, room-type availability and channel parity before publishing an increase."
              : analytics.marketPulse === "building"
                ? "Demand is strengthening. Monitor booking pace daily and prepare a controlled rate move only when the event signal has a verified source."
                : "There is no strong compression signal in the current live data. Focus on conversion, direct-channel visibility and targeted demand capture before discounting."}
          </p>
        </div>
        <div className="rounded-xl border bg-card p-5">
          <h3 className="flex items-center gap-2 font-semibold"><Info className="h-4 w-4 text-primary" /> Accuracy and coverage</h3>
          <p className="mt-2 text-sm leading-relaxed text-muted-foreground">Event intelligence is AI-assisted and must be verified against the linked organiser or ticketing source. “Source-backed” means the record has both a source URL and an attendance estimate; it is not a guarantee of attendance.</p>
          <p className="mt-3 text-xs text-muted-foreground">Last scan: {settings?.last_scan_at ? new Date(settings.last_scan_at).toLocaleString("en-IN") : "not run"}</p>
        </div>
      </div>
    </>
  );
}

function ApplyPricingDialog({ event, roomTypes, onClose }: { event: any | null; roomTypes: any[]; onClose: () => void }) {
  const qc = useQueryClient();
  const apply = useServerFn(applyEventPricing);
  const [multiplier, setMultiplier] = useState<number>(1.2);
  const [selected, setSelected] = useState<string[]>([]);
  const [push, setPush] = useState(true);
  const [initialised, setInitialised] = useState<string | null>(null);

  if (event && initialised !== event.id) {
    setInitialised(event.id);
    setMultiplier(Number(event.suggested_multiplier ?? 1.2));
    setSelected(roomTypes.map((t) => t.id));
  }

  const mut = useMutation({
    mutationFn: () => apply({ data: { id: event.id, multiplier, roomTypeIds: selected, push } }),
    onSuccess: (r: any) => {
      toast.success(`Pricing applied to ${r.applied.length} room type(s) across ${r.nights} night(s)`);
      qc.invalidateQueries({ queryKey: ["market-intel"] });
      qc.invalidateQueries({ queryKey: ["revenue-dash"] });
      onClose();
    },
    onError: (e: any) => toast.error(e?.message ?? "Could not apply pricing"),
  });

  return (
    <Dialog open={!!event} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle>Apply event pricing</DialogTitle>
          <DialogDescription>
            {event ? `${event.title} · ${event.start_date} → ${event.end_date} (${event.nights} night(s))` : ""}
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-5">
          <div>
            <div className="flex items-center justify-between">
              <Label>Rate multiplier</Label>
              <span className="font-display text-lg font-semibold">×{multiplier.toFixed(2)}</span>
            </div>
            <Slider
              className="mt-3"
              min={0.8} max={2} step={0.05}
              value={[multiplier]}
              onValueChange={(v) => setMultiplier(Number(v[0]))}
            />
            <p className="mt-1 text-xs text-muted-foreground">
              Suggested ×{event?.suggested_multiplier} based on impact {event?.impact_score} and {event?.avgOccupancy}% on-books occupancy.
            </p>
          </div>

          <div>
            <Label>Room types</Label>
            <div className="mt-2 space-y-2">
              {roomTypes.map((t) => {
                const price = Math.max(t.min_price, Math.min(t.max_price, Math.round(t.base_price * multiplier)));
                const checked = selected.includes(t.id);
                return (
                  <label key={t.id} className="flex items-center justify-between gap-3 rounded-lg border p-3 text-sm">
                    <span className="flex items-center gap-2">
                      <Checkbox
                        checked={checked}
                        onCheckedChange={(v) =>
                          setSelected((prev) => (v ? [...new Set([...prev, t.id])] : prev.filter((x) => x !== t.id)))
                        }
                      />
                      {t.name}
                    </span>
                    <span className="text-right">
                      <span className="text-muted-foreground line-through">{inr(t.base_price)}</span>{" "}
                      <span className="font-medium">{inr(price)}</span>
                    </span>
                  </label>
                );
              })}
              {roomTypes.length === 0 && <p className="text-sm text-muted-foreground">No room types configured.</p>}
            </div>
          </div>

          <label className="flex items-center justify-between rounded-lg border p-3 text-sm">
            <span>Push new rates to connected channels</span>
            <Switch checked={push} onCheckedChange={setPush} />
          </label>
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={onClose}>Cancel</Button>
          <Button onClick={() => mut.mutate()} disabled={mut.isPending || selected.length === 0}>
            <TrendingUp className="mr-2 h-4 w-4" /> {mut.isPending ? "Publishing…" : "Publish pricing"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function EventFormDialog({ open, event, defaultCity, onClose }: {
  open: boolean; event: any | null; defaultCity: string; onClose: () => void;
}) {
  const qc = useQueryClient();
  const save = useServerFn(upsertMarketEvent);
  const today = new Date().toISOString().slice(0, 10);
  const [form, setForm] = useState<any>({});
  const [key, setKey] = useState<string>("");

  const identity = `${open}:${event?.id ?? "new"}`;
  if (open && key !== identity) {
    setKey(identity);
    setForm({
      title: event?.title ?? "",
      category: event?.category ?? "conference",
      city: event?.city ?? defaultCity,
      venue: event?.venue ?? "",
      start_date: event?.start_date ?? today,
      end_date: event?.end_date ?? today,
      expected_attendance: event?.expected_attendance ?? "",
      impact_score: event?.impact_score ?? 60,
      summary: event?.summary ?? "",
      source_name: event?.source_name ?? "",
      source_url: event?.source_url ?? "",
    });
  }

  const mut = useMutation({
    mutationFn: () =>
      save({
        data: {
          ...(event?.id ? { id: event.id } : {}),
          title: String(form.title ?? "").trim(),
          category: form.category,
          city: String(form.city ?? "").trim(),
          venue: String(form.venue ?? ""),
          start_date: form.start_date,
          end_date: form.end_date,
          expected_attendance: form.expected_attendance === "" ? null : Number(form.expected_attendance),
          impact_score: Number(form.impact_score),
          summary: String(form.summary ?? ""),
          source_name: String(form.source_name ?? ""),
          source_url: String(form.source_url ?? ""),
        } as any,
      }),
    onSuccess: () => {
      toast.success(event?.id ? "Event updated" : "Event added");
      qc.invalidateQueries({ queryKey: ["market-intel"] });
      onClose();
    },
    onError: (e: any) => toast.error(e?.message ?? "Could not save event"),
  });

  const set = (k: string, v: any) => setForm((f: any) => ({ ...f, [k]: v }));

  return (
    <Dialog open={open} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-h-[90vh] max-w-2xl overflow-y-auto">
        <DialogHeader>
          <DialogTitle>{event?.id ? "Edit event" : "Add city event"}</DialogTitle>
          <DialogDescription>Events you know about locally — weddings, conferences, festivals.</DialogDescription>
        </DialogHeader>

        <div className="grid gap-4 sm:grid-cols-2">
          <div className="sm:col-span-2">
            <Label htmlFor="ev-title">Title</Label>
            <Input id="ev-title" value={form.title ?? ""} onChange={(e) => set("title", e.target.value)} placeholder="India Tech Summit 2026" />
          </div>
          <div>
            <Label>Category</Label>
            <Select value={form.category} onValueChange={(v) => set("category", v)}>
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent>
                {CATEGORIES.map((c) => (
                  <SelectItem key={c} value={c} className="capitalize">{c.replace("_", " ")}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div>
            <Label htmlFor="ev-city">City</Label>
            <Input id="ev-city" value={form.city ?? ""} onChange={(e) => set("city", e.target.value)} />
          </div>
          <div>
            <Label htmlFor="ev-start">Starts</Label>
            <Input id="ev-start" type="date" value={form.start_date ?? ""} onChange={(e) => set("start_date", e.target.value)} />
          </div>
          <div>
            <Label htmlFor="ev-end">Ends</Label>
            <Input id="ev-end" type="date" value={form.end_date ?? ""} onChange={(e) => set("end_date", e.target.value)} />
          </div>
          <div>
            <Label htmlFor="ev-venue">Venue</Label>
            <Input id="ev-venue" value={form.venue ?? ""} onChange={(e) => set("venue", e.target.value)} />
          </div>
          <div>
            <Label htmlFor="ev-att">Expected attendance</Label>
            <Input id="ev-att" type="number" min={0} value={form.expected_attendance ?? ""} onChange={(e) => set("expected_attendance", e.target.value)} />
          </div>
          <div className="sm:col-span-2">
            <div className="flex items-center justify-between">
              <Label>Demand impact</Label>
              <span className="text-sm font-medium">{form.impact_score}</span>
            </div>
            <Slider className="mt-3" min={0} max={100} step={5} value={[Number(form.impact_score ?? 60)]} onValueChange={(v) => set("impact_score", Number(v[0]))} />
          </div>
          <div className="sm:col-span-2">
            <Label htmlFor="ev-sum">Why it moves demand</Label>
            <Textarea id="ev-sum" rows={3} value={form.summary ?? ""} onChange={(e) => set("summary", e.target.value)} />
          </div>
          <div>
            <Label htmlFor="ev-src">Source name</Label>
            <Input id="ev-src" value={form.source_name ?? ""} onChange={(e) => set("source_name", e.target.value)} />
          </div>
          <div>
            <Label htmlFor="ev-url">Source link</Label>
            <Input id="ev-url" value={form.source_url ?? ""} onChange={(e) => set("source_url", e.target.value)} placeholder="https://" />
          </div>
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={onClose}>Cancel</Button>
          <Button onClick={() => mut.mutate()} disabled={mut.isPending || !String(form.title ?? "").trim()}>
            {mut.isPending ? "Saving…" : "Save event"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function SettingsPanel({ settings }: { settings: any | null }) {
  const qc = useQueryClient();
  const save = useServerFn(saveMarketSettings);
  const [city, setCity] = useState(settings?.city ?? "");
  const [state, setState] = useState(settings?.state ?? "");
  const [threshold, setThreshold] = useState<number>(Number(settings?.notify_min_impact ?? 60));
  const [autoScan, setAutoScan] = useState<boolean>(!!settings?.auto_scan_enabled);
  const [loaded, setLoaded] = useState(false);

  if (settings && !loaded) {
    setLoaded(true);
    setCity(settings.city ?? "");
    setState(settings.state ?? "");
    setThreshold(Number(settings.notify_min_impact ?? 60));
    setAutoScan(!!settings.auto_scan_enabled);
  }

  const mut = useMutation({
    mutationFn: () => save({ data: { city: city.trim(), state, notify_min_impact: threshold, auto_scan_enabled: autoScan } }),
    onSuccess: () => {
      toast.success("Market settings saved");
      qc.invalidateQueries({ queryKey: ["market-intel"] });
    },
    onError: (e: any) => toast.error(e?.message ?? "Could not save settings"),
  });

  return (
    <div className="max-w-xl space-y-5 rounded-xl border bg-card p-5">
      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <Label htmlFor="mk-city">City to watch</Label>
          <Input id="mk-city" value={city} onChange={(e) => setCity(e.target.value)} placeholder="Jaipur" />
        </div>
        <div>
          <Label htmlFor="mk-state">State</Label>
          <Input id="mk-state" value={state} onChange={(e) => setState(e.target.value)} placeholder="Rajasthan" />
        </div>
      </div>
      <div>
        <div className="flex items-center justify-between">
          <Label>Notify managers above impact</Label>
          <span className="text-sm font-medium">{threshold}</span>
        </div>
        <Slider className="mt-3" min={0} max={100} step={5} value={[threshold]} onValueChange={(v) => setThreshold(Number(v[0]))} />
      </div>
      <label className="flex items-center justify-between rounded-lg border p-3 text-sm">
        <span>
          Automatic weekly city scan
          {settings?.last_scan_at && (
            <span className="block text-xs text-muted-foreground">
              Last scan {new Date(settings.last_scan_at).toLocaleString("en-IN")}
            </span>
          )}
        </span>
        <Switch checked={autoScan} onCheckedChange={setAutoScan} />
      </label>
      <Button onClick={() => mut.mutate()} disabled={mut.isPending || !city.trim()}>
        {mut.isPending ? "Saving…" : "Save settings"}
      </Button>
    </div>
  );
}
