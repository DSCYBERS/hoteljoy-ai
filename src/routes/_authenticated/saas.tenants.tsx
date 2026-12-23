import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import {
  Building2,
  ShieldCheck,
  CheckCircle2,
  AlertTriangle,
  Clock,
  ExternalLink,
  Plus,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { PageHeader } from "@/components/page-header";

export const Route = createFileRoute("/_authenticated/saas/tenants")({
  component: SaaSTenantsPage,
});

const DEMO_TENANTS = [
  {
    orgId: "org_palm_oasis_goa",
    name: "",
    tier: "GROWTH_HOTEL",
    status: "ACTIVE",
    properties: 1,
    rooms: 85,
    joined: "Nov 19, 2026",
    gracePeriod: null,
  },
  {
    orgId: "org_himalayan_retreat",
    name: "Himalayan Alpine Lodges",
    tier: "STARTER_BOUTIQUE",
    status: "ACTIVE",
    properties: 1,
    rooms: 32,
    joined: "Nov 10, 2026",
    gracePeriod: null,
  },
  {
    orgId: "org_royal_heritage_jaipur",
    name: "Royal Heritage Palaces",
    tier: "ENTERPRISE_CHAIN",
    status: "GRACE_PERIOD",
    properties: 4,
    rooms: 340,
    joined: "Oct 15, 2026",
    gracePeriod: "Dec 03, 2026",
  },
];

function SaaSTenantsPage() {
  const [tenants] = useState(DEMO_TENANTS);

  return (
    <div className="space-y-6">
      <PageHeader
        title="SaaS Tenant Fleet & Organizations"
        description="Supervise multi-tenant organizations, plan subscriptions, and operational business continuity."
        actions={
          <Button size="sm" className="text-xs">
            <Plus className="h-3.5 w-3.5 mr-1" /> Provision New Tenant
          </Button>
        }
      />

      <Card className="border-border/60">
        <CardHeader className="pb-3">
          <CardTitle className="text-base flex items-center justify-between">
            <span>Subscribed Hotel Organizations</span>
            <Badge variant="outline" className="text-xs font-normal">
              Operations Preserved Invariant Active
            </Badge>
          </CardTitle>
          <CardDescription className="text-xs">
            Live operational status across all managed hotel SaaS accounts.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="overflow-x-auto">
            <table className="w-full text-xs text-left">
              <thead className="border-b border-border/50 text-muted-foreground uppercase text-[10px] tracking-wider">
                <tr>
                  <th className="py-2.5 px-3">Organization</th>
                  <th className="py-2.5 px-3">Plan Tier</th>
                  <th className="py-2.5 px-3">Status</th>
                  <th className="py-2.5 px-3">Properties / Rooms</th>
                  <th className="py-2.5 px-3">Business Continuity</th>
                  <th className="py-2.5 px-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border/40">
                {tenants.map((t) => (
                  <tr key={t.orgId} className="hover:bg-muted/20">
                    <td className="py-3 px-3">
                      <div className="font-semibold text-foreground">{t.name}</div>
                      <div className="text-[10px] text-muted-foreground font-mono">{t.orgId}</div>
                    </td>
                    <td className="py-3 px-3 font-mono">{t.tier}</td>
                    <td className="py-3 px-3">
                      {t.status === "ACTIVE" ? (
                        <Badge className="bg-emerald-500/10 text-emerald-600 border-emerald-500/20 text-[10px]">
                          <CheckCircle2 className="h-2.5 w-2.5 mr-1" /> Active
                        </Badge>
                      ) : (
                        <Badge className="bg-amber-500/10 text-amber-600 border-amber-500/20 text-[10px]">
                          <Clock className="h-2.5 w-2.5 mr-1" /> Grace Period
                        </Badge>
                      )}
                    </td>
                    <td className="py-3 px-3">
                      {t.properties} Properties · {t.rooms} Rooms
                    </td>
                    <td className="py-3 px-3">
                      <span className="text-[11px] text-emerald-600 dark:text-emerald-400 font-medium">
                        ✓ Operations Preserved
                      </span>
                    </td>
                    <td className="py-3 px-3 text-right">
                      <Button variant="ghost" size="sm" className="h-7 text-xs">
                        Manage <ExternalLink className="h-3 w-3 ml-1" />
                      </Button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
