import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { useEffect } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";
import {
  Sparkles,
  Building2,
  Globe,
  Palette,
  ShieldCheck,
  CheckCircle2,
  Percent,
  TrendingUp,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { PageHeader } from "@/components/page-header";
import { getWhiteLabelControlPlane, saveWhiteLabelControlPlane } from "@/lib/white-label.functions";

export const Route = createFileRoute("/_authenticated/saas/white-label")({
  component: SaaSWhiteLabelPage,
});

function SaaSWhiteLabelPage() {
  const qc = useQueryClient();
  const getControlPlane = useServerFn(getWhiteLabelControlPlane);
  const saveControlPlane = useServerFn(saveWhiteLabelControlPlane);
  const { data, isLoading, isError } = useQuery({ queryKey: ["white-label-control-plane"], queryFn: () => getControlPlane() });
  const [partnerName, setPartnerName] = useState("");
  const [customDomain, setCustomDomain] = useState("");
  const [primaryColor, setPrimaryColor] = useState("#0F172A");
  const [accentColor, setAccentColor] = useState("#059669");
  const saveMutation = useMutation({
    mutationFn: () => saveControlPlane({ data: { partnerName, customDomain, primaryColor, accentColor } }),
    onSuccess: () => { toast.success("White-label settings saved"); qc.invalidateQueries({ queryKey: ["white-label-control-plane"] }); },
    onError: (error: any) => toast.error(error?.message ?? "Could not save white-label settings"),
  });

  useEffect(() => {
    const settings = data?.settings;
    if (!settings) return;
    setPartnerName(settings.partner_name ?? "");
    setCustomDomain(settings.custom_domain ?? "");
    setPrimaryColor(settings.primary_color ?? "#0F172A");
    setAccentColor(settings.accent_color ?? "#059669");
  }, [data?.settings]);

  return (
    <div className="space-y-6">
      <PageHeader
        title="White-Label & Reseller Command Center"
        description="Manage custom branded portal, partner domains, and hotel fleet reseller agreements."
        actions={
          <Badge variant="outline" className="bg-emerald-500/10 text-emerald-600 border-emerald-500/20 text-xs">
            <ShieldCheck className="h-3.5 w-3.5 mr-1" /> {data?.settings?.status === "ACTIVE" ? "Reseller Tier Active" : "Configuration draft"}
          </Badge>
        }
      />

      {isError && <p className="text-sm text-destructive">White-label settings could not be loaded. Verify your workspace role and try again.</p>}
      {!isLoading && !data?.settings && !isError && <p className="text-sm text-muted-foreground">No white-label configuration exists yet. Enter your brand details and save to create this workspace configuration.</p>}

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <Card className="md:col-span-2 border-border/60">
          <CardHeader>
            <div className="flex items-center gap-2">
              <Palette className="h-4 w-4 text-primary" />
              <CardTitle className="text-base">Custom Visual Branding</CardTitle>
            </div>
            <CardDescription className="text-xs">
              Configure your branded portal styling, logos, and custom client domains.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div>
              <Label htmlFor="brandName" className="text-xs">Reseller Partner Brand Name</Label>
              <Input
                id="brandName"
                value={partnerName}
                onChange={(e) => setPartnerName(e.target.value)}
                className="mt-1 text-xs"
              />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label htmlFor="primaryColor" className="text-xs">Primary Brand Color</Label>
                <div className="flex items-center gap-2 mt-1">
                  <input
                    type="color"
                    value={primaryColor}
                    onChange={(e) => setPrimaryColor(e.target.value)}
                    className="h-8 w-8 rounded border cursor-pointer"
                  />
                  <Input
                    id="primaryColor"
                    value={primaryColor}
                    onChange={(e) => setPrimaryColor(e.target.value)}
                    className="text-xs font-mono"
                  />
                </div>
              </div>
              <div>
                <Label htmlFor="accentColor" className="text-xs">Accent Color</Label>
                <div className="flex items-center gap-2 mt-1">
                  <input
                    type="color"
                    value={accentColor}
                    onChange={(e) => setAccentColor(e.target.value)}
                    className="h-8 w-8 rounded border cursor-pointer"
                  />
                  <Input
                    id="accentColor"
                    value={accentColor}
                    onChange={(e) => setAccentColor(e.target.value)}
                    className="text-xs font-mono"
                  />
                </div>
              </div>
            </div>

            <div>
              <Label htmlFor="domain" className="text-xs">Custom Reseller Portal Domain</Label>
              <Input
                id="domain"
                value={customDomain}
                onChange={(e) => setCustomDomain(e.target.value)}
                className="mt-1 text-xs"
              />
              <p className="text-[11px] text-muted-foreground mt-1">
                Point a CNAME record to <code>cname.edge.hoteljoy.ai</code>. Managed SSL will provision automatically.
              </p>
            </div>

            <div className="pt-2">
              <Button onClick={() => saveMutation.mutate()} size="sm" className="text-xs" disabled={saveMutation.isPending || !partnerName.trim()}>
                {saveMutation.isPending ? "Saving…" : "Save White-Label Settings"}
              </Button>
            </div>
          </CardContent>
        </Card>

        {/* Reseller Stats */}
        <div className="space-y-6">
          <Card className="border-border/60">
            <CardHeader className="pb-3">
              <CardTitle className="text-sm flex items-center gap-1.5">
                <Percent className="h-4 w-4 text-emerald-500" />
                Reseller Terms
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-3 text-xs">
              <div className="flex justify-between py-1 border-b border-border/40">
                <span className="text-muted-foreground">Revenue Share:</span>
                <span className="font-semibold">{data?.settings ? `${Number(data.settings.commission_pct ?? 0).toFixed(2)}%` : "Not configured"}</span>
              </div>
              <div className="flex justify-between py-1 border-b border-border/40">
                <span className="text-muted-foreground">Managed Hotels:</span>
                <span className="font-semibold">{isLoading ? "…" : `${data?.stats.properties ?? 0} Properties`}</span>
              </div>
              <div className="flex justify-between py-1 border-b border-border/40">
                <span className="text-muted-foreground">Active Rooms:</span>
                <span className="font-semibold">{isLoading ? "…" : `${data?.stats.rooms ?? 0} Rooms`}</span>
              </div>
              <div className="flex justify-between py-1">
                <span className="text-muted-foreground">Settlement Cycle:</span>
                <span className="font-semibold">{data?.settings ? "Monthly · terms not configured" : "Not configured"}</span>
              </div>
            </CardContent>
          </Card>

          <Card className="border-border/60 bg-muted/20">
            <CardHeader className="pb-2">
              <CardTitle className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                Live Branding Preview
              </CardTitle>
            </CardHeader>
            <CardContent className="text-xs space-y-2">
              <div
                className="p-4 rounded-lg text-white font-medium text-center shadow-sm"
                style={{ backgroundColor: primaryColor }}
              >
                {partnerName || "Your partner brand"}
                <div className="text-[11px] font-normal opacity-80 mt-0.5">
                  Powered by AI Hotel OS
                </div>
              </div>
              <div className="text-[10px] text-muted-foreground text-center">
                Legal entity details on GST invoices remain strictly canonical.
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
