import { createFileRoute, useNavigate, Link } from "@tanstack/react-router";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import {
  listOtaProviders, getOtaConnection, createOtaConnection, saveOtaCredentials,
  updateOtaConnection, probeOtaConnection, upsertOtaRoomMapping, deleteOtaRoomMapping,
  upsertOtaRatePlanMapping, deleteOtaRatePlanMapping, queueOtaJob,
} from "@/lib/ota.functions";
import { PageHeader } from "@/components/page-header";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Switch } from "@/components/ui/switch";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { cn } from "@/lib/utils";
import { WIZARD_STEPS, AUTH_LABEL, STATUS_LABEL, STATUS_TONE, isValidUuid } from "@/lib/ota/catalog";
import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { Check, ChevronRight, ChevronLeft, Loader2, Trash2, ShieldCheck } from "lucide-react";

type Search = { id?: string; provider?: string };

export const Route = createFileRoute("/_authenticated/ota/connect")({
  validateSearch: (s: Record<string, unknown>): Search => ({
    id: typeof s.id === "string" ? s.id : undefined,
    provider: typeof s.provider === "string" ? s.provider : undefined,
  }),
  head: () => ({
    meta: [
      { title: "Connect an OTA Channel — AI Hotel OS" },
      { name: "description", content: "Guided wizard: provider, credentials, property, room and rate-plan mapping, tax, test sync and activation." },
      { property: "og:title", content: "Connect an OTA Channel — AI Hotel OS" },
      { property: "og:description", content: "Step-by-step channel onboarding with validation and test sync." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: ConnectWizard,
});

const STEP_KEYS = WIZARD_STEPS.map((s) => s.key) as string[];

function credentialFields(authMethod: string): { key: string; label: string; type?: string }[] {
  switch (authMethod) {
    case "api_key": return [{ key: "base_url", label: "API base URL" }, { key: "api_key", label: "API key", type: "password" }];
    case "basic": return [{ key: "base_url", label: "API base URL" }, { key: "username", label: "Username" }, { key: "password", label: "Password", type: "password" }];
    case "oauth2": return [{ key: "base_url", label: "API base URL" }, { key: "client_id", label: "Client ID" }, { key: "client_secret", label: "Client secret", type: "password" }, { key: "refresh_token", label: "Refresh token", type: "password" }];
    case "xml_credentials": return [{ key: "base_url", label: "XML endpoint" }, { key: "hotel_code", label: "Hotel / property code" }, { key: "username", label: "Username" }, { key: "password", label: "Password", type: "password" }];
    default: return [];
  }
}

function ConnectWizard() {
  const search = Route.useSearch();
  const navigate = useNavigate();
  const qc = useQueryClient();

  const providersFn = useServerFn(listOtaProviders);
  const getFn = useServerFn(getOtaConnection);
  const createFn = useServerFn(createOtaConnection);
  const credsFn = useServerFn(saveOtaCredentials);
  const updateFn = useServerFn(updateOtaConnection);
  const probeFn = useServerFn(probeOtaConnection);
  const jobFn = useServerFn(queueOtaJob);

  const providers = useQuery({ queryKey: ["ota-providers"], queryFn: () => providersFn() });
  const conn = useQuery({
    queryKey: ["ota-connection", search.id],
    queryFn: () => getFn({ data: { id: search.id! } }),
    enabled: !!search.id,
  });

  const data: any = conn.data;
  const connection = data?.connection;
  const provider = connection?.ota_providers;
  const [step, setStep] = useState<string>("provider");
  const current = search.id ? step === "provider" ? (connection?.wizard_step ?? "auth") : step : "provider";
  const idx = Math.max(0, STEP_KEYS.indexOf(current));

  function goto(key: string) { setStep(key); }
  function refresh() { qc.invalidateQueries({ queryKey: ["ota-connection", search.id] }); }

  // ------------------------------------------------------- provider step
  const [providerId, setProviderId] = useState(isValidUuid(search.provider) ? search.provider : "");
  const [label, setLabel] = useState("");
  const idempotencyRef = useRef<string>(typeof crypto !== "undefined" ? crypto.randomUUID() : `idem_${Date.now()}`);

  useEffect(() => {
    if (!providers.data || !search.provider) return;
    const match = (providers.data as any[]).find(
      (p) => p.id === search.provider || p.slug === search.provider,
    );
    if (match) {
      setProviderId(match.id);
      setLabel((prev) => prev || `${match.name} — Main property`);
    }
  }, [providers.data, search.provider]);

  const create = useMutation({
    mutationFn: () => {
      if (!isValidUuid(providerId)) {
        throw new Error("Please select a valid distribution partner.");
      }
      const cleanLabel = label.trim().replace(/\s+/g, " ");
      if (!cleanLabel) {
        throw new Error("Please enter a connection label.");
      }
      return createFn({
        data: {
          provider_id: providerId,
          label: cleanLabel,
          idempotency_key: idempotencyRef.current,
        },
      });
    },
    onSuccess: (row: any) => {
      toast.success("Channel created");
      idempotencyRef.current = typeof crypto !== "undefined" ? crypto.randomUUID() : `idem_${Date.now()}`;
      setStep("auth");
      navigate({ to: "/ota/connect", search: { id: row.id } });
    },
    onError: (e: any) => toast.error(e.message || "Unable to create OTA connection."),
  });

  const selectedProvider = (providers.data ?? []).find((p: any) => p.id === providerId);

  // ------------------------------------------------------- generic mutations
  const patch = useMutation({
    mutationFn: (d: any) => updateFn({ data: { id: search.id!, ...d } }),
    onSuccess: () => { refresh(); },
    onError: (e: any) => toast.error(e.message),
  });
  const probe = useMutation({
    mutationFn: (kind: any) => probeFn({ data: { id: search.id!, kind } }),
    onSuccess: (r: any) => {
      if (r.ok) {
        toast.success(r.message);
      } else {
        toast.error(r.message);
      }
      refresh();
    },
    onError: (e: any) => toast.error(e.message),
  });

  return (
    <div>
      <PageHeader
        title="Connect a channel"
        description="Guided onboarding: credentials, mapping, tax, test sync and activation."
      />

      <div className="mb-6 flex flex-wrap gap-2">
        {WIZARD_STEPS.map((s, i) => {
          const done = i < idx;
          const active = s.key === current;
          return (
            <button
              key={s.key}
              disabled={!search.id && s.key !== "provider"}
              onClick={() => search.id && goto(s.key)}
              className={cn(
                "flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-medium transition-colors disabled:opacity-40",
                active ? "border-primary bg-primary text-primary-foreground"
                  : done ? "border-emerald-500/40 bg-emerald-500/10 text-emerald-700"
                  : "bg-card text-muted-foreground",
              )}
            >
              {done ? <Check className="h-3 w-3" /> : <span className="tabular-nums">{i + 1}</span>} {s.label}
            </button>
          );
        })}
      </div>

      {connection && (
        <div className="mb-4 flex flex-wrap items-center gap-2 text-sm">
          <span className="font-medium">{connection.label}</span>
          <Badge variant="secondary" className={STATUS_TONE[connection.status]}>{STATUS_LABEL[connection.status]}</Badge>
          <span className="text-xs text-muted-foreground">{provider?.name} · {AUTH_LABEL[provider?.auth_method] ?? provider?.auth_method}</span>
          <Link to="/ota" className="ml-auto text-xs text-muted-foreground hover:underline">Back to control center</Link>
        </div>
      )}

      <div className="rounded-xl border bg-card p-5">
        {/* PROVIDER */}
        {current === "provider" && (
          <div className="max-w-xl space-y-4">
            {providers.isError && (
              <div className="rounded-lg border border-destructive/30 bg-destructive/10 p-3 text-xs text-destructive flex items-center justify-between gap-2">
                <span>Unable to load OTA provider registry. Please retry.</span>
                <Button size="sm" variant="outline" className="h-7 text-xs" onClick={() => providers.refetch()}>
                  Retry
                </Button>
              </div>
            )}
            <div>
              <Label>Partner</Label>
              <Select
                disabled={providers.isLoading || (providers.data ?? []).length === 0}
                value={providerId}
                onValueChange={(v) => {
                  setProviderId(v);
                  const p = (providers.data ?? []).find((x: any) => x.id === v);
                  if (p && !label) setLabel(`${p.name} — Main property`);
                }}
              >
                <SelectTrigger>
                  <SelectValue placeholder={providers.isLoading ? "Loading partners…" : "Choose a distribution partner"} />
                </SelectTrigger>
                <SelectContent>
                  {(providers.data ?? []).map((p: any) => (
                    <SelectItem key={p.id} value={p.id}>{p.name}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label>Connection label</Label>
              <Input value={label} onChange={(e) => setLabel(e.target.value)} placeholder="e.g. Booking.com — Main property" maxLength={120} />
              <p className="mt-1 text-xs text-muted-foreground">Hotels can hold several connections per partner (multi-property or multi-brand).</p>
            </div>
            {(selectedProvider?.requires_partner_approval || selectedProvider?.requires_certification) && (
              <div className="rounded-lg bg-amber-500/10 p-3 text-xs text-amber-700">
                <ShieldCheck className="mr-1 inline h-3.5 w-3.5" />
                This partner issues API credentials only after a signed agreement and certification. The connection starts in “awaiting partner approval” — you can finish mapping now and activate once credentials arrive.
              </div>
            )}
            <Button disabled={!isValidUuid(providerId) || !label.trim() || create.isPending || providers.isLoading} onClick={() => create.mutate()}>
              {create.isPending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />} Create & continue
            </Button>
          </div>
        )}

        {/* AUTH */}
        {current === "auth" && connection && (
          <AuthStep
            authMethod={provider?.auth_method ?? "api_key"}
            hint={connection.credential_hint}
            onSave={async (creds, expires) => {
              await credsFn({ data: { id: connection.id, credentials: creds, expires_at: expires || null } });
              toast.success("Credentials encrypted and stored");
              refresh();
              goto("validate");
            }}
            onSkip={() => goto("validate")}
          />
        )}

        {/* VALIDATE */}
        {current === "validate" && connection && (
          <div className="max-w-xl space-y-4">
            <p className="text-sm text-muted-foreground">Run a live credential check against the partner. Errors are logged to the sync history with a plain-language explanation.</p>
            <div className="flex gap-2">
              <Button
                variant={connection.health === "healthy" ? "outline" : "default"}
                onClick={async () => {
                  const r: any = await probe.mutateAsync("validate");
                  if (r?.ok) goto("property");
                }}
                disabled={probe.isPending}
              >
                {probe.isPending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />} Validate credentials
              </Button>
              <Button variant={connection.health === "healthy" ? "default" : "outline"} onClick={() => goto("property")}>
                {connection.health === "healthy" ? "Continue" : "Skip"} <ChevronRight className="ml-1 h-4 w-4" />
              </Button>
            </div>
            {connection.last_error && <div className="rounded-lg bg-destructive/10 p-3 text-xs text-destructive">{connection.last_error}</div>}
            {connection.health === "healthy" && <div className="rounded-lg bg-emerald-500/10 p-3 text-xs text-emerald-700">Partner reachable and credentials accepted.</div>}
          </div>
        )}


        {/* PROPERTY */}
        {current === "property" && connection && (
          <PropertyStep
            connection={connection}
            onDiscover={() => probe.mutateAsync("properties")}
            onSave={async (code, name) => {
              await patch.mutateAsync({ external_property_id: code, external_property_name: name, wizard_step: "rooms" });
              toast.success("Property linked");
              goto("rooms");
            }}
          />
        )}

        {/* ROOMS */}
        {current === "rooms" && connection && (
          <RoomStep
            connectionId={connection.id}
            roomTypes={data.roomTypes}
            mappings={data.roomMappings}
            onDiscover={() => probe.mutateAsync("rooms")}
            onChanged={refresh}
            onNext={() => { patch.mutate({ wizard_step: "rates" }); goto("rates"); }}
          />
        )}

        {/* RATES */}
        {current === "rates" && connection && (
          <RateStep
            connectionId={connection.id}
            mappings={data.ratePlanMappings}
            roomMappings={data.roomMappings}
            onDiscover={() => probe.mutateAsync("rate_plans")}
            onChanged={refresh}
            onNext={() => { patch.mutate({ wizard_step: "tax" }); goto("tax"); }}
          />
        )}

        {/* TAX */}
        {current === "tax" && connection && (
          <TaxStep
            connection={connection}
            onSave={async (tax, commission) => {
              await patch.mutateAsync({ tax_settings: tax, commission_pct: commission, wizard_step: "sync" });
              toast.success("Tax configuration saved");
              goto("sync");
            }}
          />
        )}

        {/* SYNC */}
        {current === "sync" && connection && (
          <SyncStep
            connection={connection}
            onSave={async (settings) => {
              await patch.mutateAsync({ sync_settings: settings, wizard_step: "test" });
              toast.success("Sync settings saved");
              goto("test");
            }}
          />
        )}

        {/* TEST */}
        {current === "test" && connection && (
          <TestStep
            connectionId={connection.id}
            events={data.events}
            onRun={async () => { await jobFn({ data: { connection_id: connection.id, kind: "test_sync", run: true } }); refresh(); }}
            onNext={() => { patch.mutate({ wizard_step: "activate" }); goto("activate"); }}
          />
        )}

        {/* ACTIVATE */}
        {current === "activate" && connection && (
          <div className="max-w-xl space-y-4">
            {provider?.requires_certification && connection.status !== "connected" ? (
              <div className="space-y-3">
                <div className="rounded-lg bg-amber-500/10 p-4 text-sm text-amber-800">
                  <div className="font-medium">Partner approval checklist</div>
                  <ul className="mt-2 list-disc space-y-1 pl-5 text-xs">
                    <li>Signed distribution agreement with {provider?.name}</li>
                    <li>Property ID / hotel code issued by the partner</li>
                    <li>Connectivity certification test completed</li>
                    <li>Production credentials received and stored in this wizard</li>
                  </ul>
                </div>
                <p className="text-xs text-muted-foreground">Mapping is saved and ready. Activate once the partner confirms certification.</p>
              </div>
            ) : (
              <p className="text-sm text-muted-foreground">Everything is mapped. Activating starts scheduled booking pulls and inventory/rate pushes for this channel.</p>
            )}
            <div className="flex gap-2">
              <Button onClick={async () => { await patch.mutateAsync({ status: "connected", wizard_step: "activate" }); toast.success("Channel activated"); navigate({ to: "/ota" }); }}>
                Activate channel
              </Button>
              <Button variant="outline" onClick={() => patch.mutate({ status: "paused" })}>Save as paused</Button>
            </div>
          </div>
        )}
      </div>

      {search.id && (
        <div className="mt-4 flex justify-between">
          <Button variant="ghost" size="sm" disabled={idx <= 1} onClick={() => goto(STEP_KEYS[idx - 1]!)}>
            <ChevronLeft className="mr-1 h-4 w-4" /> Back
          </Button>
          <Button variant="ghost" size="sm" disabled={idx >= STEP_KEYS.length - 1} onClick={() => goto(STEP_KEYS[idx + 1]!)}>
            Next <ChevronRight className="ml-1 h-4 w-4" />
          </Button>
        </div>
      )}
    </div>
  );
}

function AuthStep({ authMethod, hint, onSave, onSkip }: { authMethod: string; hint: string | null; onSave: (c: Record<string, string>, expires: string) => Promise<void>; onSkip: () => void }) {
  const fields = credentialFields(authMethod);
  const [vals, setVals] = useState<Record<string, string>>({});
  const [expires, setExpires] = useState("");
  const [busy, setBusy] = useState(false);

  if (fields.length === 0) {
    return (
      <div className="max-w-xl space-y-4">
        <p className="text-sm text-muted-foreground">{AUTH_LABEL[authMethod] ?? "No credentials required"} — nothing to store for this partner.</p>
        <Button onClick={onSkip}>Continue</Button>
      </div>
    );
  }

  return (
    <div className="max-w-xl space-y-4">
      <p className="text-sm text-muted-foreground">Credentials are encrypted (AES-256-GCM) before they touch the database and are never returned to the browser.</p>
      {hint && <div className="rounded-lg bg-muted p-2 text-xs text-muted-foreground">Stored: {hint}</div>}
      {fields.map((f) => (
        <div key={f.key}>
          <Label>{f.label}</Label>
          <Input type={f.type ?? "text"} value={vals[f.key] ?? ""} onChange={(e) => setVals({ ...vals, [f.key]: e.target.value })} autoComplete="off" />
        </div>
      ))}
      <div>
        <Label>Credential expiry (optional)</Label>
        <Input type="date" value={expires} onChange={(e) => setExpires(e.target.value)} />
      </div>
      <div className="flex gap-2">
        <Button disabled={busy} onClick={async () => { setBusy(true); try { await onSave(vals, expires); } finally { setBusy(false); } }}>
          {busy && <Loader2 className="mr-2 h-4 w-4 animate-spin" />} Save credentials
        </Button>
        <Button variant="outline" onClick={onSkip}>Skip for now</Button>
      </div>
    </div>
  );
}

function PropertyStep({ connection, onDiscover, onSave }: { connection: any; onDiscover: () => Promise<any>; onSave: (code: string, name: string) => Promise<void> }) {
  const [refs, setRefs] = useState<{ code: string; name: string }[]>([]);
  const [code, setCode] = useState(connection.external_property_id ?? "");
  const [name, setName] = useState(connection.external_property_name ?? "");
  const [busy, setBusy] = useState(false);

  return (
    <div className="max-w-xl space-y-4">
      <p className="text-sm text-muted-foreground">Link the partner's property record to this hotel.</p>
      <Button variant="outline" disabled={busy} onClick={async () => { setBusy(true); try { const r = await onDiscover(); setRefs(r?.refs ?? []); } finally { setBusy(false); } }}>
        {busy && <Loader2 className="mr-2 h-4 w-4 animate-spin" />} Discover properties
      </Button>
      {refs.length > 0 && (
        <Select value={code} onValueChange={(v) => { setCode(v); setName(refs.find((r) => r.code === v)?.name ?? ""); }}>
          <SelectTrigger><SelectValue placeholder="Select the partner property" /></SelectTrigger>
          <SelectContent>{refs.map((r) => <SelectItem key={r.code} value={r.code}>{r.name} ({r.code})</SelectItem>)}</SelectContent>
        </Select>
      )}
      <div className="grid gap-3 sm:grid-cols-2">
        <div><Label>Property / hotel code</Label><Input value={code} onChange={(e) => setCode(e.target.value)} /></div>
        <div><Label>Property name</Label><Input value={name} onChange={(e) => setName(e.target.value)} /></div>
      </div>
      <Button disabled={!code.trim()} onClick={() => onSave(code.trim(), name.trim())}>Save & continue</Button>
    </div>
  );
}

function RoomStep({ connectionId, roomTypes, mappings, onDiscover, onChanged, onNext }: any) {
  const upsert = useServerFn(upsertOtaRoomMapping);
  const del = useServerFn(deleteOtaRoomMapping);
  const [refs, setRefs] = useState<{ code: string; name: string }[]>([]);
  const [busy, setBusy] = useState(false);
  const [form, setForm] = useState({ external_room_code: "", external_room_name: "", room_type_id: "", allocation: 5 });

  async function save() {
    try {
      await upsert({ data: { connection_id: connectionId, external_room_code: form.external_room_code.trim(), external_room_name: form.external_room_name || null, room_type_id: form.room_type_id || null, allocation: Number(form.allocation), active: true } });
      toast.success("Room mapped");
      setForm({ external_room_code: "", external_room_name: "", room_type_id: "", allocation: 5 });
      onChanged();
    } catch (e: any) { toast.error(e.message); }
  }

  return (
    <div className="space-y-5">
      <p className="text-sm text-muted-foreground">Map each partner room code to one of your room types and set how many rooms to allocate to this channel.</p>
      <Button variant="outline" disabled={busy} onClick={async () => { setBusy(true); try { const r = await onDiscover(); setRefs(r?.refs ?? []); } finally { setBusy(false); } }}>
        {busy && <Loader2 className="mr-2 h-4 w-4 animate-spin" />} Discover partner rooms
      </Button>

      <div className="grid gap-3 md:grid-cols-5">
        <div className="md:col-span-1">
          <Label>Partner code</Label>
          {refs.length > 0 ? (
            <Select value={form.external_room_code} onValueChange={(v) => setForm({ ...form, external_room_code: v, external_room_name: refs.find((r) => r.code === v)?.name ?? "" })}>
              <SelectTrigger><SelectValue placeholder="Code" /></SelectTrigger>
              <SelectContent>{refs.map((r) => <SelectItem key={r.code} value={r.code}>{r.code}</SelectItem>)}</SelectContent>
            </Select>
          ) : <Input value={form.external_room_code} onChange={(e) => setForm({ ...form, external_room_code: e.target.value })} />}
        </div>
        <div><Label>Partner name</Label><Input value={form.external_room_name} onChange={(e) => setForm({ ...form, external_room_name: e.target.value })} /></div>
        <div>
          <Label>Your room type</Label>
          <Select value={form.room_type_id} onValueChange={(v) => setForm({ ...form, room_type_id: v })}>
            <SelectTrigger><SelectValue placeholder="Room type" /></SelectTrigger>
            <SelectContent>{(roomTypes ?? []).map((t: any) => <SelectItem key={t.id} value={t.id}>{t.name}</SelectItem>)}</SelectContent>
          </Select>
        </div>
        <div><Label>Allocation</Label><Input type="number" min={0} value={form.allocation} onChange={(e) => setForm({ ...form, allocation: Number(e.target.value) })} /></div>
        <div className="flex items-end"><Button className="w-full" disabled={!form.external_room_code.trim()} onClick={save}>Add mapping</Button></div>
      </div>

      <div className="rounded-xl border overflow-x-auto">
        <Table>
          <TableHeader><TableRow><TableHead>Partner room</TableHead><TableHead>Your room type</TableHead><TableHead className="text-right">Allocation</TableHead><TableHead></TableHead></TableRow></TableHeader>
          <TableBody>
            {(mappings ?? []).map((m: any) => (
              <TableRow key={m.id}>
                <TableCell className="text-sm"><span className="font-mono text-xs">{m.external_room_code}</span> {m.external_room_name ? `· ${m.external_room_name}` : ""}</TableCell>
                <TableCell className="text-sm">{m.room_types?.name ?? <span className="text-destructive">unmapped</span>}</TableCell>
                <TableCell className="text-right text-sm">{m.allocation}</TableCell>
                <TableCell className="text-right">
                  <Button size="sm" variant="ghost" className="text-destructive" onClick={async () => { await del({ data: { id: m.id } }); onChanged(); }}><Trash2 className="h-3.5 w-3.5" /></Button>
                </TableCell>
              </TableRow>
            ))}
            {(mappings ?? []).length === 0 && <TableRow><TableCell colSpan={4} className="py-6 text-center text-sm text-muted-foreground">No room mappings yet.</TableCell></TableRow>}
          </TableBody>
        </Table>
      </div>

      <Button onClick={onNext}>Continue <ChevronRight className="ml-1 h-4 w-4" /></Button>
    </div>
  );
}

function RateStep({ connectionId, mappings, roomMappings, onDiscover, onChanged, onNext }: any) {
  const upsert = useServerFn(upsertOtaRatePlanMapping);
  const del = useServerFn(deleteOtaRatePlanMapping);
  const [refs, setRefs] = useState<{ code: string; name: string }[]>([]);
  const [busy, setBusy] = useState(false);
  const [form, setForm] = useState({
    external_rate_plan_code: "", external_rate_plan_name: "", internal_plan_code: "BAR",
    internal_plan_name: "Best Available Rate", room_mapping_id: "", markup_pct: 0, gst_pct: 12, prices_include_tax: false,
  });

  async function save() {
    try {
      await upsert({ data: {
        connection_id: connectionId,
        external_rate_plan_code: form.external_rate_plan_code.trim(),
        external_rate_plan_name: form.external_rate_plan_name || null,
        internal_plan_code: form.internal_plan_code, internal_plan_name: form.internal_plan_name,
        room_mapping_id: form.room_mapping_id || null,
        markup_pct: Number(form.markup_pct), gst_pct: Number(form.gst_pct),
        prices_include_tax: form.prices_include_tax, active: true,
      } });
      toast.success("Rate plan mapped");
      onChanged();
    } catch (e: any) { toast.error(e.message); }
  }

  return (
    <div className="space-y-5">
      <p className="text-sm text-muted-foreground">Map partner rate plans to your internal plans, with an optional channel markup.</p>
      <Button variant="outline" disabled={busy} onClick={async () => { setBusy(true); try { const r = await onDiscover(); setRefs(r?.refs ?? []); } finally { setBusy(false); } }}>
        {busy && <Loader2 className="mr-2 h-4 w-4 animate-spin" />} Discover rate plans
      </Button>

      <div className="grid gap-3 md:grid-cols-4">
        <div>
          <Label>Partner plan code</Label>
          {refs.length > 0 ? (
            <Select value={form.external_rate_plan_code} onValueChange={(v) => setForm({ ...form, external_rate_plan_code: v, external_rate_plan_name: refs.find((r) => r.code === v)?.name ?? "" })}>
              <SelectTrigger><SelectValue placeholder="Code" /></SelectTrigger>
              <SelectContent>{refs.map((r) => <SelectItem key={r.code} value={r.code}>{r.name}</SelectItem>)}</SelectContent>
            </Select>
          ) : <Input value={form.external_rate_plan_code} onChange={(e) => setForm({ ...form, external_rate_plan_code: e.target.value })} />}
        </div>
        <div><Label>Your plan code</Label><Input value={form.internal_plan_code} onChange={(e) => setForm({ ...form, internal_plan_code: e.target.value })} /></div>
        <div><Label>Your plan name</Label><Input value={form.internal_plan_name} onChange={(e) => setForm({ ...form, internal_plan_name: e.target.value })} /></div>
        <div>
          <Label>Room mapping</Label>
          <Select value={form.room_mapping_id} onValueChange={(v) => setForm({ ...form, room_mapping_id: v })}>
            <SelectTrigger><SelectValue placeholder="All rooms" /></SelectTrigger>
            <SelectContent>{(roomMappings ?? []).map((m: any) => <SelectItem key={m.id} value={m.id}>{m.external_room_code}</SelectItem>)}</SelectContent>
          </Select>
        </div>
        <div><Label>Markup %</Label><Input type="number" value={form.markup_pct} onChange={(e) => setForm({ ...form, markup_pct: Number(e.target.value) })} /></div>
        <div><Label>GST %</Label><Input type="number" value={form.gst_pct} onChange={(e) => setForm({ ...form, gst_pct: Number(e.target.value) })} /></div>
        <div className="flex items-center gap-2 pt-6">
          <Switch checked={form.prices_include_tax} onCheckedChange={(v) => setForm({ ...form, prices_include_tax: v })} />
          <span className="text-sm">Prices include tax</span>
        </div>
        <div className="flex items-end"><Button className="w-full" disabled={!form.external_rate_plan_code.trim()} onClick={save}>Add mapping</Button></div>
      </div>

      <div className="rounded-xl border overflow-x-auto">
        <Table>
          <TableHeader><TableRow><TableHead>Partner plan</TableHead><TableHead>Your plan</TableHead><TableHead className="text-right">Markup</TableHead><TableHead className="text-right">GST</TableHead><TableHead></TableHead></TableRow></TableHeader>
          <TableBody>
            {(mappings ?? []).map((m: any) => (
              <TableRow key={m.id}>
                <TableCell className="text-sm"><span className="font-mono text-xs">{m.external_rate_plan_code}</span> {m.external_rate_plan_name ? `· ${m.external_rate_plan_name}` : ""}</TableCell>
                <TableCell className="text-sm">{m.internal_plan_name}</TableCell>
                <TableCell className="text-right text-sm">{Number(m.markup_pct)}%</TableCell>
                <TableCell className="text-right text-sm">{Number(m.gst_pct)}%{m.prices_include_tax ? " incl." : ""}</TableCell>
                <TableCell className="text-right"><Button size="sm" variant="ghost" className="text-destructive" onClick={async () => { await del({ data: { id: m.id } }); onChanged(); }}><Trash2 className="h-3.5 w-3.5" /></Button></TableCell>
              </TableRow>
            ))}
            {(mappings ?? []).length === 0 && <TableRow><TableCell colSpan={5} className="py-6 text-center text-sm text-muted-foreground">No rate plan mappings yet.</TableCell></TableRow>}
          </TableBody>
        </Table>
      </div>

      <Button onClick={onNext}>Continue <ChevronRight className="ml-1 h-4 w-4" /></Button>
    </div>
  );
}

function TaxStep({ connection, onSave }: { connection: any; onSave: (tax: Record<string, boolean | number>, commission: number) => Promise<void> }) {
  const t = (connection.tax_settings ?? {}) as any;
  const [gst, setGst] = useState<number>(Number(t.gst_pct ?? 12));
  const [inclusive, setInclusive] = useState<boolean>(!!t.prices_include_tax);
  const [serviceCharge, setServiceCharge] = useState<number>(Number(t.service_charge_pct ?? 0));
  const [commission, setCommission] = useState<number>(Number(connection.commission_pct ?? 0));

  return (
    <div className="max-w-xl space-y-4">
      <p className="text-sm text-muted-foreground">How prices are sent to this channel and how partner commission is booked.</p>
      <div className="grid gap-3 sm:grid-cols-2">
        <div><Label>GST %</Label><Input type="number" value={gst} onChange={(e) => setGst(Number(e.target.value))} /></div>
        <div><Label>Service charge %</Label><Input type="number" value={serviceCharge} onChange={(e) => setServiceCharge(Number(e.target.value))} /></div>
        <div><Label>Commission %</Label><Input type="number" value={commission} onChange={(e) => setCommission(Number(e.target.value))} /></div>
      </div>
      <div className="flex items-center gap-2">
        <Switch checked={inclusive} onCheckedChange={setInclusive} />
        <span className="text-sm">Rates pushed to this channel are tax-inclusive</span>
      </div>
      <Button onClick={() => onSave({ gst_pct: gst, prices_include_tax: inclusive, service_charge_pct: serviceCharge }, commission)}>Save & continue</Button>
    </div>
  );
}

function SyncStep({ connection, onSave }: { connection: any; onSave: (s: Record<string, boolean | number>) => Promise<void> }) {
  const s = (connection.sync_settings ?? {}) as any;
  const [pull, setPull] = useState(s.pull_reservations !== false);
  const [inv, setInv] = useState(s.push_inventory !== false);
  const [rates, setRates] = useState(s.push_rates !== false);
  const [interval, setInterval] = useState<number>(Number(s.interval_minutes ?? 15));

  return (
    <div className="max-w-xl space-y-4">
      <Row label="Import bookings automatically" checked={pull} onChange={setPull} />
      <Row label="Push availability & stop-sell" checked={inv} onChange={setInv} />
      <Row label="Push rates & restrictions" checked={rates} onChange={setRates} />
      <div><Label>Sync interval (minutes)</Label><Input type="number" min={5} max={1440} value={interval} onChange={(e) => setInterval(Number(e.target.value))} /></div>
      <Button onClick={() => onSave({ pull_reservations: pull, push_inventory: inv, push_rates: rates, interval_minutes: interval })}>Save & continue</Button>
    </div>
  );
}

function Row({ label, checked, onChange }: { label: string; checked: boolean; onChange: (v: boolean) => void }) {
  return (
    <div className="flex items-center justify-between rounded-lg border p-3">
      <span className="text-sm">{label}</span>
      <Switch checked={checked} onCheckedChange={onChange} />
    </div>
  );
}

function TestStep({ events, onRun, onNext }: { connectionId: string; events: any[]; onRun: () => Promise<void>; onNext: () => void }) {
  const [busy, setBusy] = useState(false);
  return (
    <div className="space-y-4">
      <p className="text-sm text-muted-foreground">Run an end-to-end test: validate credentials, pull bookings and push a sample of inventory and rates.</p>
      <div className="flex gap-2">
        <Button disabled={busy} onClick={async () => { setBusy(true); try { await onRun(); toast.success("Test sync executed"); } catch (e: any) { toast.error(e.message); } finally { setBusy(false); } }}>
          {busy && <Loader2 className="mr-2 h-4 w-4 animate-spin" />} Run test sync
        </Button>
        <Button variant="outline" onClick={onNext}>Continue <ChevronRight className="ml-1 h-4 w-4" /></Button>
      </div>
      <div className="rounded-xl border overflow-x-auto">
        <Table>
          <TableHeader><TableRow><TableHead>Event</TableHead><TableHead>Level</TableHead><TableHead>Message</TableHead></TableRow></TableHeader>
          <TableBody>
            {(events ?? []).slice(0, 12).map((e: any) => (
              <TableRow key={e.id}>
                <TableCell className="text-xs font-mono">{e.kind}</TableCell>
                <TableCell><Badge variant="secondary" className={e.level === "error" ? "bg-destructive/15 text-destructive" : ""}>{e.level}</Badge></TableCell>
                <TableCell className="text-sm">{e.message}</TableCell>
              </TableRow>
            ))}
            {(events ?? []).length === 0 && <TableRow><TableCell colSpan={3} className="py-6 text-center text-sm text-muted-foreground">No events yet.</TableCell></TableRow>}
          </TableBody>
        </Table>
      </div>
    </div>
  );
}
