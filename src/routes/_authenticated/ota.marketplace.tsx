import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { listOtaProviders, listOtaConnections } from "@/lib/ota.functions";
import { PageHeader } from "@/components/page-header";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { CATEGORY_LABEL, AUTH_LABEL, CAPABILITY_LABEL, capsOf } from "@/lib/ota/catalog";
import { useState } from "react";
import { Search, Plug, ShieldCheck, ExternalLink } from "lucide-react";

export const Route = createFileRoute("/_authenticated/ota/marketplace")({
  head: () => ({
    meta: [
      { title: "OTA Integration Marketplace — AI Hotel OS" },
      { name: "description", content: "Browse OTA, GDS, wholesaler and travel-agency integrations and connect them to your hotel." },
      { property: "og:title", content: "OTA Integration Marketplace — AI Hotel OS" },
      { property: "og:description", content: "Search partners, compare capabilities and start a guided connection." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: MarketplacePage,
});

function MarketplacePage() {
  const providers = useServerFn(listOtaProviders);
  const conns = useServerFn(listOtaConnections);
  const navigate = useNavigate();
  const [q, setQ] = useState("");
  const [cat, setCat] = useState("all");

  const { data } = useQuery({ queryKey: ["ota-providers"], queryFn: () => providers() });
  const { data: connections } = useQuery({ queryKey: ["ota-connections"], queryFn: () => conns() });

  const rows = (data ?? []).filter((p: any) => {
    const hitQ = !q || `${p.name} ${p.description ?? ""}`.toLowerCase().includes(q.toLowerCase());
    return hitQ && (cat === "all" || p.category === cat);
  });
  const cats = Array.from(new Set((data ?? []).map((p: any) => p.category)));
  const countFor = (id: string) => (connections ?? []).filter((c: any) => c.provider_id === id).length;

  return (
    <div>
      <PageHeader title="Integration Marketplace" description="Every distribution partner, their capabilities and what it takes to go live." />

      <div className="mb-6 flex flex-wrap gap-3">
        <div className="relative min-w-[240px] flex-1">
          <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-muted-foreground" />
          <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search partners…" className="pl-9" />
        </div>
        <Select value={cat} onValueChange={setCat}>
          <SelectTrigger className="w-[220px]"><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All categories</SelectItem>
            {cats.map((c: any) => <SelectItem key={c} value={c}>{CATEGORY_LABEL[c] ?? c}</SelectItem>)}
          </SelectContent>
        </Select>
      </div>

      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        {rows.map((p: any) => (
          <div key={p.id} className="flex flex-col rounded-xl border bg-card p-4">
            <div className="flex items-start justify-between gap-2">
              <div className="flex items-center gap-3">
                <div className="grid h-10 w-10 place-items-center rounded-lg bg-muted font-display text-sm font-semibold">
                  {p.logo_text ?? p.name.slice(0, 2).toUpperCase()}
                </div>
                <div>
                  <div className="font-medium leading-tight">{p.name}</div>
                  <div className="text-xs text-muted-foreground">{CATEGORY_LABEL[p.category] ?? p.category}</div>
                </div>
              </div>
              {countFor(p.id) > 0 && <Badge variant="secondary" className="bg-emerald-500/15 text-emerald-600">{countFor(p.id)} linked</Badge>}
            </div>

            <p className="mt-3 text-sm text-muted-foreground">{p.description}</p>

            <div className="mt-3 flex flex-wrap gap-1">
              {capsOf(p.capabilities).map((k) => <Badge key={k} variant="outline" className="text-[11px]">{CAPABILITY_LABEL[k]}</Badge>)}
            </div>

            <dl className="mt-4 grid grid-cols-2 gap-2 text-xs">
              <div><dt className="text-muted-foreground">Auth</dt><dd>{AUTH_LABEL[p.auth_method] ?? p.auth_method}</dd></div>
              <div><dt className="text-muted-foreground">Commission</dt><dd>{Number(p.default_commission_pct)}%</dd></div>
              <div><dt className="text-muted-foreground">Rate limit</dt><dd>{p.rate_limit_per_min}/min</dd></div>
              <div><dt className="text-muted-foreground">Onboarding</dt><dd>{p.requires_certification ? "Certification required" : "Self-service"}</dd></div>
            </dl>

            {p.integration_guide && (
              <div className="mt-3 rounded-lg bg-muted/60 p-3 text-xs text-muted-foreground">{p.integration_guide}</div>
            )}

            <div className="mt-4 flex items-center gap-2">
              <Button size="sm" onClick={() => navigate({ to: "/ota/connect", search: { provider: p.id } })}>
                <Plug className="mr-1.5 h-3.5 w-3.5" /> {p.requires_certification ? "Start onboarding" : "Connect"}
              </Button>
              {p.requires_certification && <Badge variant="secondary" className="bg-amber-500/15 text-amber-600"><ShieldCheck className="mr-1 h-3 w-3" /> Approval</Badge>}
              {p.website && (
                <a href={p.website} target="_blank" rel="noreferrer" className="ml-auto text-xs text-muted-foreground hover:underline">
                  Docs <ExternalLink className="inline h-3 w-3" />
                </a>
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
