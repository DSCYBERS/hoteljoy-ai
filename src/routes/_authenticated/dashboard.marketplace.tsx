// AI HOTEL OS — PHASE 8
// Global Hospitality Marketplace & Developer Platform Command Center
import { createFileRoute } from '@tanstack/react-router';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useServerFn } from '@tanstack/react-start';
import { useState } from 'react';
import { toast } from 'sonner';
import {
  getMarketplaceOverview,
  installMarketplaceApp,
  revokeMarketplaceApp,
} from '@/lib/marketplace.functions';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import {
  Store,
  Layers,
  Code2,
  Cpu,
  Globe2,
  ShieldCheck,
  RefreshCw,
  Lock,
  CheckCircle2,
  AlertTriangle,
  KeyRound,
  Radio,
  Printer,
  Sliders,
} from 'lucide-react';

export const Route = createFileRoute('/_authenticated/dashboard/marketplace')({
  component: MarketplaceCommandCenterPage,
});

function MarketplaceCommandCenterPage() {
  const queryClient = useQueryClient();
  const [activeTab, setActiveTab] = useState('directory');

  const fetchOverviewFn = useServerFn(getMarketplaceOverview);
  const installAppFn = useServerFn(installMarketplaceApp);
  const revokeAppFn = useServerFn(revokeMarketplaceApp);

  const { data, isLoading, refetch } = useQuery({
    queryKey: ['marketplace-overview'],
    queryFn: () => fetchOverviewFn(),
  });

  const installMutation = useMutation({
    mutationFn: (args: { appId: string; scopes: string[] }) =>
      installAppFn({
        data: {
          organizationId: data?.organizationId || 'org_grand_horizon',
          appId: args.appId,
          targetProperties: [data?.propertyId || 'prop_horizon_bay'],
          approvedScopes: args.scopes,
          installedBy: 'Operations Director',
        },
      }),
    onSuccess: () => {
      toast.success('App installed and permissions authorized');
      queryClient.invalidateQueries({ queryKey: ['marketplace-overview'] });
    },
    onError: (err: any) => {
      toast.error(err.message || 'Installation failed');
    },
  });

  const revokeMutation = useMutation({
    mutationFn: (installationId: string) =>
      revokeAppFn({
        data: {
          installationId,
          organizationId: data?.organizationId || 'org_grand_horizon',
          reason: 'Revoked by hotel administrator via command center',
        },
      }),
    onSuccess: () => {
      toast.success('App access immediately revoked and tokens invalidated');
      queryClient.invalidateQueries({ queryKey: ['marketplace-overview'] });
    },
    onError: (err: any) => {
      toast.error(err.message || 'Revocation failed');
    },
  });

  if (isLoading || !data) {
    return (
      <div className="flex h-96 items-center justify-center space-x-2 text-muted-foreground">
        <RefreshCw className="h-6 w-6 animate-spin text-primary" />
        <span>Loading Global Marketplace & Partner Platform...</span>
      </div>
    );
  }

  const { organizationId, propertyId, publishedApps, installations, developerApps, devices, regionalConfig, regions } =
    data;

  return (
    <div className="space-y-6 p-6">
      {/* Top Banner */}
      <div className="flex flex-col justify-between gap-4 md:flex-row md:items-center">
        <div>
          <div className="flex items-center space-x-3">
            <h1 className="text-3xl font-extrabold tracking-tight">Global Hospitality Marketplace</h1>
            <Badge variant="outline" className="border-primary/50 text-primary">
              Phase 8 Global SaaS
            </Badge>
            <Badge variant="secondary" className="bg-emerald-500/10 text-emerald-600 dark:text-emerald-400">
              OAuth 2.0 (RFC 9700)
            </Badge>
          </div>
          <p className="mt-1 text-sm text-muted-foreground">
            App Directory · Developer APIs · Multi-Region Residency ({regionalConfig?.homeRegionId}) · Hotel Hardware Hub · AI Agent Marketplace
          </p>
        </div>

        <div className="flex items-center space-x-3">
          <Button variant="outline" size="sm" onClick={() => refetch()} className="gap-2">
            <RefreshCw className="h-4 w-4" />
            Refresh
          </Button>
        </div>
      </div>

      {/* Tabs */}
      <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-4">
        <TabsList className="grid grid-cols-2 md:grid-cols-5 h-auto gap-2 bg-muted/60 p-1">
          <TabsTrigger value="directory" className="gap-2">
            <Store className="h-4 w-4" /> App Directory
          </TabsTrigger>
          <TabsTrigger value="installations" className="gap-2">
            <ShieldCheck className="h-4 w-4" /> Installed Integrations
          </TabsTrigger>
          <TabsTrigger value="developer" className="gap-2">
            <Code2 className="h-4 w-4" /> Developer Portal
          </TabsTrigger>
          <TabsTrigger value="hardware" className="gap-2">
            <Printer className="h-4 w-4" /> Hardware Hub
          </TabsTrigger>
          <TabsTrigger value="regional" className="gap-2">
            <Globe2 className="h-4 w-4" /> Regional Residency
          </TabsTrigger>
        </TabsList>

        {/* TAB 1: App Directory */}
        <TabsContent value="directory" className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {publishedApps.map((app) => {
              const latestVer = app.versions[app.versions.length - 1];
              const isInstalled = installations.some((i) => i.appId === app.id && i.status === 'ACTIVE');

              return (
                <Card key={app.id} className="flex flex-col justify-between">
                  <CardHeader>
                    <div className="flex items-start justify-between">
                      <div>
                        <Badge variant="outline" className="mb-2 text-xs">
                          {app.category}
                        </Badge>
                        <CardTitle className="text-lg">{app.name}</CardTitle>
                      </div>
                      <Badge variant="secondary" className="font-mono text-xs">
                        v{app.currentVersion}
                      </Badge>
                    </div>
                    <CardDescription className="text-xs line-clamp-3">
                      {app.shortDescription}
                    </CardDescription>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <div className="space-y-2 border-t pt-3 text-xs">
                      <div className="flex justify-between">
                        <span className="text-muted-foreground">Pricing:</span>
                        <span className="font-semibold">
                          {app.pricingModel === 'FREE'
                            ? 'Free'
                            : `$${((app.monthlyPriceCents || 0) / 100).toFixed(2)}/mo`}
                        </span>
                      </div>
                      <div>
                        <span className="text-muted-foreground">Requested Scopes:</span>
                        <div className="flex flex-wrap gap-1 mt-1">
                          {latestVer.requestedScopes.map((sc, i) => (
                            <Badge key={i} variant="outline" className="text-[10px] font-mono">
                              {sc}
                            </Badge>
                          ))}
                        </div>
                      </div>
                    </div>

                    <div className="pt-2">
                      {isInstalled ? (
                        <Button variant="outline" size="sm" className="w-full text-emerald-600 gap-1.5" disabled>
                          <CheckCircle2 className="h-4 w-4" /> Installed & Active
                        </Button>
                      ) : (
                        <Button
                          size="sm"
                          className="w-full gap-1.5"
                          disabled={installMutation.isPending}
                          onClick={() =>
                            installMutation.mutate({
                              appId: app.id,
                              scopes: latestVer.requestedScopes,
                            })
                          }
                        >
                          <Store className="h-4 w-4" /> Install Application
                        </Button>
                      )}
                    </div>
                  </CardContent>
                </Card>
              );
            })}
          </div>
        </TabsContent>

        {/* TAB 2: Installed Integrations */}
        <TabsContent value="installations" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Tenant Installed Integrations & Consent Registry</CardTitle>
              <CardDescription>
                Organization: {organizationId} · Explicit scopes authorized by hotel administrator.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-3">
              {installations.length === 0 ? (
                <div className="p-6 text-center text-sm text-muted-foreground">
                  No applications installed yet. Browse the App Directory to add integrations.
                </div>
              ) : (
                installations.map((inst) => (
                  <div
                    key={inst.id}
                    className="flex flex-col md:flex-row md:items-center justify-between p-4 border rounded-lg bg-card gap-4"
                  >
                    <div className="space-y-1">
                      <div className="flex items-center space-x-2">
                        <span className="font-bold text-sm">{inst.appId}</span>
                        <Badge
                          variant={
                            inst.status === 'ACTIVE'
                              ? 'default'
                              : inst.status === 'REVOKED'
                              ? 'destructive'
                              : 'secondary'
                          }
                        >
                          {inst.status}
                        </Badge>
                        <span className="text-xs text-muted-foreground font-mono">v{inst.versionNumber}</span>
                      </div>
                      <div className="text-xs text-muted-foreground">
                        Installed By: {inst.installedBy} · Properties: {inst.approvedProperties.join(', ')}
                      </div>
                      <div className="flex flex-wrap gap-1 mt-1">
                        {inst.approvedScopes.map((sc, i) => (
                          <Badge key={i} variant="outline" className="text-[10px] font-mono">
                            {sc}
                          </Badge>
                        ))}
                      </div>
                    </div>

                    <div>
                      {inst.status === 'ACTIVE' && (
                        <Button
                          variant="destructive"
                          size="sm"
                          disabled={revokeMutation.isPending}
                          onClick={() => revokeMutation.mutate(inst.id)}
                        >
                          Revoke Access
                        </Button>
                      )}
                    </div>
                  </div>
                ))
              )}
            </CardContent>
          </Card>
        </TabsContent>

        {/* TAB 3: Developer Portal */}
        <TabsContent value="developer" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Developer Applications & OAuth Client Credentials</CardTitle>
              <CardDescription>
                Manage registered applications, client IDs, and secret key rotation.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              {developerApps.map((devApp) => (
                <div key={devApp.id} className="p-4 border rounded-lg bg-muted/20 space-y-3">
                  <div className="flex items-center justify-between">
                    <div>
                      <h4 className="font-bold text-sm">{devApp.name}</h4>
                      <div className="text-xs text-muted-foreground font-mono">app_id: {devApp.id}</div>
                    </div>
                    <Badge>{devApp.status}</Badge>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs font-mono">
                    <div className="p-2 border rounded bg-card">
                      <div className="text-muted-foreground mb-1">OAuth Client ID</div>
                      <div className="truncate font-bold">{devApp.clientId}</div>
                    </div>
                    <div className="p-2 border rounded bg-card">
                      <div className="text-muted-foreground mb-1">Webhook Secret Key</div>
                      <div className="truncate font-bold">{devApp.webhookSigningSecret}</div>
                    </div>
                  </div>
                </div>
              ))}
            </CardContent>
          </Card>
        </TabsContent>

        {/* TAB 4: Hardware Hub */}
        <TabsContent value="hardware" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Hotel Hardware Hub & Local Bridge</CardTitle>
              <CardDescription>
                Property: {propertyId} · On-premises door locks, keycard encoders, and receipt printers.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-2">
                {devices.map((d) => (
                  <div key={d.id} className="flex items-center justify-between p-3 border rounded bg-card text-sm">
                    <div className="flex items-center space-x-3">
                      <Badge variant="outline">{d.deviceType}</Badge>
                      <div>
                        <div className="font-semibold">{d.manufacturer} {d.model}</div>
                        <div className="text-xs text-muted-foreground">IP: {d.ipAddress || 'USB / Local Socket'}</div>
                      </div>
                    </div>
                    <Badge variant={d.state === 'READY' ? 'default' : 'secondary'}>{d.state}</Badge>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* TAB 5: Regional Residency */}
        <TabsContent value="regional" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Regional Cloud Infrastructure & Data Residency</CardTitle>
              <CardDescription>
                Home Region: <Badge>{regionalConfig?.homeRegionId}</Badge> · Accounting Currency: <Badge>{regionalConfig?.accountingCurrency}</Badge>
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                {regions.map((r) => (
                  <div
                    key={r.id}
                    className={`p-4 border rounded-lg ${
                      regionalConfig?.homeRegionId === r.id ? 'border-primary/50 bg-primary/5' : 'bg-card'
                    }`}
                  >
                    <div className="flex items-center justify-between mb-2">
                      <span className="font-mono text-xs font-bold">{r.id}</span>
                      {r.isEuSovereign && <Badge variant="outline" className="text-[10px]">EU Sovereign</Badge>}
                    </div>
                    <div className="font-bold text-sm">{r.name}</div>
                    <div className="text-xs text-muted-foreground mt-2">
                      {regionalConfig?.homeRegionId === r.id ? 'Authoritative Primary Writer' : 'Secondary Read Replica'}
                    </div>
                  </div>
                ))}
              </div>

              <div className="p-3 border rounded bg-muted/20 text-xs space-y-1">
                <div className="font-bold">Leader Fencing Epoch: {regionalConfig?.writeFencingEpoch}</div>
                <div className="text-muted-foreground">
                  Monotonically increasing fencing tokens prevent split-brain booking writes during failover.
                </div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}
