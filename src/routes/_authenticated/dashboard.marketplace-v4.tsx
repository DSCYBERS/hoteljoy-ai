// AI HOTEL OS — PHASE 8 V4
// Enterprise Integration Platform & Global Marketplace Command Center
import { createFileRoute } from '@tanstack/react-router';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useServerFn } from '@tanstack/react-start';
import { useState } from 'react';
import { toast } from 'sonner';
import {
  getMarketplaceV4Overview,
  installApplicationV4,
  revokeApplicationV4,
  reviewAiApprovalV4,
  dispatchTestCloudEventV4,
  runCertificationV4,
  emergencyControlV4
} from '@/lib/marketplace-v4.functions';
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
  FileCheck,
  Bot,
  Activity,
  Flame,
  ShieldAlert,
  Send,
  CreditCard
} from 'lucide-react';

export const Route = createFileRoute('/_authenticated/dashboard/marketplace-v4')({
  component: MarketplaceV4CommandCenterPage,
});

function MarketplaceV4CommandCenterPage() {
  const queryClient = useQueryClient();
  const [activeTab, setActiveTab] = useState('apps');

  const fetchOverviewFn = useServerFn(getMarketplaceV4Overview);
  const installAppFn = useServerFn(installApplicationV4);
  const revokeAppFn = useServerFn(revokeApplicationV4);
  const reviewAiApprovalFn = useServerFn(reviewAiApprovalV4);
  const dispatchWebhookFn = useServerFn(dispatchTestCloudEventV4);
  const runCertFn = useServerFn(runCertificationV4);
  const emergencyControlFn = useServerFn(emergencyControlV4);

  const { data, isLoading, refetch } = useQuery({
    queryKey: ['marketplace-v4-overview'],
    queryFn: () => fetchOverviewFn(),
  });

  const installMutation = useMutation({
    mutationFn: (args: { appId: string; scopes: string[] }) =>
      installAppFn({
        data: {
          appId: args.appId,
          tenantId: data?.tenantId || 'tenant_grand_horizon',
          allowedProperties: [data?.propertyId || 'prop_horizon_bay'],
          grantedScopes: args.scopes,
          consentApprovedByUserId: 'mgr_horizon_01'
        }
      }),
    onSuccess: () => {
      toast.success('Application installed successfully with property-scoped permissions.');
      queryClient.invalidateQueries({ queryKey: ['marketplace-v4-overview'] });
    },
    onError: (err: any) => toast.error(`Installation failed: ${err.message}`)
  });

  const revokeMutation = useMutation({
    mutationFn: (args: { installationId: string }) =>
      revokeAppFn({
        data: {
          installationId: args.installationId,
          hotelId: data?.propertyId || 'prop_horizon_bay'
        }
      }),
    onSuccess: () => {
      toast.success('Application installation revoked.');
      queryClient.invalidateQueries({ queryKey: ['marketplace-v4-overview'] });
    },
    onError: (err: any) => toast.error(`Revocation failed: ${err.message}`)
  });

  const aiApprovalMutation = useMutation({
    mutationFn: (args: { approvalId: string; action: 'APPROVE' | 'REJECT' }) =>
      reviewAiApprovalFn({
        data: {
          approvalId: args.approvalId,
          action: args.action,
          reviewerUserId: 'operator_human_01',
          rejectionReason: args.action === 'REJECT' ? 'Disallowed by revenue manager' : undefined
        }
      }),
    onSuccess: () => {
      toast.success('AI authorization decision recorded.');
      queryClient.invalidateQueries({ queryKey: ['marketplace-v4-overview'] });
    },
    onError: (err: any) => toast.error(`Decision recording failed: ${err.message}`)
  });

  const testWebhookMutation = useMutation({
    mutationFn: (args: { appId: string }) =>
      dispatchWebhookFn({
        data: {
          appId: args.appId,
          tenantId: data?.tenantId || 'tenant_grand_horizon',
          propertyId: data?.propertyId || 'prop_horizon_bay',
          eventType: 'reservation.checked_in',
          data: { reservationId: 'res_sample_88', guestName: 'Elena Rostova', roomNumber: '402' }
        }
      }),
    onSuccess: (res) => {
      toast.success(`CloudEvent dispatched! Status: ${res.delivery.status}`);
      queryClient.invalidateQueries({ queryKey: ['marketplace-v4-overview'] });
    },
    onError: (err: any) => toast.error(`Webhook test failed: ${err.message}`)
  });

  const runCertMutation = useMutation({
    mutationFn: (args: { appId: string }) =>
      runCertFn({
        data: { appId: args.appId }
      }),
    onSuccess: (res) => {
      toast.success(`Certification complete: ${res.certification.passCount}/${res.certification.totalTests} tests passed.`);
      queryClient.invalidateQueries({ queryKey: ['marketplace-v4-overview'] });
    },
    onError: (err: any) => toast.error(`Certification failed: ${err.message}`)
  });

  const emergencyMutation = useMutation({
    mutationFn: (args: { action: any; targetId: string; reason: string }) =>
      emergencyControlFn({
        data: {
          action: args.action,
          targetId: args.targetId,
          reason: args.reason,
          operatorId: 'operator_admin_01'
        }
      }),
    onSuccess: () => {
      toast.success('Emergency control action executed.');
      queryClient.invalidateQueries({ queryKey: ['marketplace-v4-overview'] });
    },
    onError: (err: any) => toast.error(`Emergency action failed: ${err.message}`)
  });

  if (isLoading) {
    return (
      <div className="flex h-96 items-center justify-center">
        <RefreshCw className="h-8 w-8 animate-spin text-primary" />
        <span className="ml-3 text-sm text-muted-foreground">Loading Integration Platform Fabric...</span>
      </div>
    );
  }

  const metrics = data?.metrics || {
    totalRegisteredApps: 0,
    totalActiveInstallations: 0,
    webhookQueueDepth: 0,
    webhookDlqCount: 0,
    healthyHardwareBridges: 0,
    activeAiExtensions: 0,
    pendingAiApprovals: 0,
    pausedApplicationsCount: 0
  };

  return (
    <div className="flex flex-col gap-6 p-6">
      {/* Header */}
      <div className="flex flex-col justify-between gap-4 md:flex-row md:items-center">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-2xl font-bold tracking-tight">Phase 8 V4 — Integration Fabric & Global Marketplace</h1>
            <Badge variant="outline" className="border-emerald-500/30 bg-emerald-500/10 text-emerald-600">
              Enterprise Grade
            </Badge>
          </div>
          <p className="text-sm text-muted-foreground">
            RFC 9700/10017 OAuth 2.1, CloudEvents 1.0, Physical Lock Safety Invariants, 5-Ledger Financial Segregation & AI Sandbox.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="outline" size="sm" onClick={() => refetch()}>
            <RefreshCw className="mr-2 h-4 w-4" />
            Refresh Telemetry
          </Button>
        </div>
      </div>

      {/* Fleet Health KPI Cards */}
      <div className="grid grid-cols-2 gap-4 md:grid-cols-4 lg:grid-cols-6">
        <Card className="bg-card/50">
          <CardHeader className="p-4 pb-2">
            <CardDescription className="text-xs font-medium">Registered Apps</CardDescription>
            <CardTitle className="text-2xl font-bold">{metrics.totalRegisteredApps}</CardTitle>
          </CardHeader>
          <CardContent className="p-4 pt-0 text-xs text-muted-foreground">
            Platform catalogue
          </CardContent>
        </Card>

        <Card className="bg-card/50">
          <CardHeader className="p-4 pb-2">
            <CardDescription className="text-xs font-medium">Active Installs</CardDescription>
            <CardTitle className="text-2xl font-bold text-emerald-600">{metrics.totalActiveInstallations}</CardTitle>
          </CardHeader>
          <CardContent className="p-4 pt-0 text-xs text-muted-foreground">
            Property scoped
          </CardContent>
        </Card>

        <Card className="bg-card/50">
          <CardHeader className="p-4 pb-2">
            <CardDescription className="text-xs font-medium">Hardware Bridges</CardDescription>
            <CardTitle className="text-2xl font-bold text-blue-600">{metrics.healthyHardwareBridges}</CardTitle>
          </CardHeader>
          <CardContent className="p-4 pt-0 text-xs text-muted-foreground">
            mTLS verified
          </CardContent>
        </Card>

        <Card className="bg-card/50">
          <CardHeader className="p-4 pb-2">
            <CardDescription className="text-xs font-medium">Webhook DLQ</CardDescription>
            <CardTitle className={`text-2xl font-bold ${metrics.webhookDlqCount > 0 ? 'text-amber-500' : 'text-slate-600'}`}>
              {metrics.webhookDlqCount}
            </CardTitle>
          </CardHeader>
          <CardContent className="p-4 pt-0 text-xs text-muted-foreground">
            Failed deliveries
          </CardContent>
        </Card>

        <Card className="bg-card/50">
          <CardHeader className="p-4 pb-2">
            <CardDescription className="text-xs font-medium">AI Approvals Pending</CardDescription>
            <CardTitle className={`text-2xl font-bold ${metrics.pendingAiApprovals > 0 ? 'text-amber-600' : 'text-emerald-600'}`}>
              {metrics.pendingAiApprovals}
            </CardTitle>
          </CardHeader>
          <CardContent className="p-4 pt-0 text-xs text-muted-foreground">
            Human-in-the-loop gate
          </CardContent>
        </Card>

        <Card className="bg-card/50">
          <CardHeader className="p-4 pb-2">
            <CardDescription className="text-xs font-medium">Paused Apps</CardDescription>
            <CardTitle className={`text-2xl font-bold ${metrics.pausedApplicationsCount > 0 ? 'text-rose-600' : 'text-slate-600'}`}>
              {metrics.pausedApplicationsCount}
            </CardTitle>
          </CardHeader>
          <CardContent className="p-4 pt-0 text-xs text-muted-foreground">
            Kill-switch active
          </CardContent>
        </Card>
      </div>

      {/* Tabs */}
      <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
        <TabsList className="grid w-full grid-cols-7">
          <TabsTrigger value="apps" className="text-xs">
            <Store className="mr-1.5 h-3.5 w-3.5" />
            Apps & Consent
          </TabsTrigger>
          <TabsTrigger value="developer" className="text-xs">
            <Code2 className="mr-1.5 h-3.5 w-3.5" />
            Developer Trust
          </TabsTrigger>
          <TabsTrigger value="webhooks" className="text-xs">
            <Send className="mr-1.5 h-3.5 w-3.5" />
            CloudEvents
          </TabsTrigger>
          <TabsTrigger value="hardware" className="text-xs">
            <Cpu className="mr-1.5 h-3.5 w-3.5" />
            Door Lock Safety
          </TabsTrigger>
          <TabsTrigger value="ledgers" className="text-xs">
            <CreditCard className="mr-1.5 h-3.5 w-3.5" />
            Multi-Ledger
          </TabsTrigger>
          <TabsTrigger value="ai" className="text-xs">
            <Bot className="mr-1.5 h-3.5 w-3.5" />
            AI Sandbox
          </TabsTrigger>
          <TabsTrigger value="emergency" className="text-xs">
            <ShieldAlert className="mr-1.5 h-3.5 w-3.5" />
            Emergency Switch
          </TabsTrigger>
        </TabsList>

        {/* Tab 1: Apps & Consent */}
        <TabsContent value="apps" className="mt-4 flex flex-col gap-4">
          <div className="grid gap-4 md:grid-cols-2">
            {data?.apps?.map((app: any) => {
              const installed = data?.installations?.find((i: any) => i.appId === app.id && i.status === 'INSTALLED_ACTIVE');
              return (
                <Card key={app.id} className="border-border/60">
                  <CardHeader>
                    <div className="flex items-start justify-between">
                      <div>
                        <CardTitle className="text-base">{app.name}</CardTitle>
                        <CardDescription className="text-xs font-mono">{app.slug}</CardDescription>
                      </div>
                      <Badge variant={app.status === 'APPROVED' ? 'default' : 'secondary'}>
                        {app.status}
                      </Badge>
                    </div>
                  </CardHeader>
                  <CardContent className="flex flex-col gap-3 text-sm">
                    <p className="text-muted-foreground text-xs">{app.description}</p>
                    <div className="flex flex-wrap gap-1">
                      {app.requiredScopes?.map((scope: string) => (
                        <Badge key={scope} variant="outline" className="text-[10px]">
                          {scope}
                        </Badge>
                      ))}
                    </div>
                    <div className="mt-2 flex items-center justify-between border-t pt-3">
                      <div className="text-xs text-muted-foreground">
                        Category: <span className="font-semibold text-foreground">{app.category}</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => runCertMutation.mutate({ appId: app.id })}
                          disabled={runCertMutation.isPending}
                        >
                          <FileCheck className="mr-1 h-3.5 w-3.5" />
                          Certify
                        </Button>
                        {installed ? (
                          <Button
                            size="sm"
                            variant="destructive"
                            onClick={() => revokeMutation.mutate({ installationId: installed.id })}
                            disabled={revokeMutation.isPending}
                          >
                            Revoke
                          </Button>
                        ) : (
                          <Button
                            size="sm"
                            onClick={() => installMutation.mutate({ appId: app.id, scopes: app.requiredScopes })}
                            disabled={installMutation.isPending || app.status !== 'APPROVED'}
                          >
                            Install
                          </Button>
                        )}
                      </div>
                    </div>
                  </CardContent>
                </Card>
              );
            })}
          </div>
        </TabsContent>

        {/* Tab 2: Developer Trust */}
        <TabsContent value="developer" className="mt-4 flex flex-col gap-4">
          <Card>
            <CardHeader>
              <CardTitle className="text-base">Verified Developer Organizations</CardTitle>
              <CardDescription className="text-xs">
                Organization verification status, MFA enforcement, and RFC 9700/10017 OAuth client credentials.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {data?.developers?.map((dev: any) => (
                  <div key={dev.id} className="flex flex-col justify-between rounded-lg border p-4 md:flex-row md:items-center">
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-semibold">{dev.organizationName}</span>
                        <Badge variant="outline" className="border-emerald-500/40 text-emerald-600 text-xs">
                          {dev.verificationStatus}
                        </Badge>
                      </div>
                      <p className="text-xs text-muted-foreground mt-1">Contact: {dev.primaryContactEmail} | HQ: {dev.headquartersCountry}</p>
                    </div>
                    <div className="mt-2 text-xs font-mono text-muted-foreground md:mt-0">
                      ID: {dev.id}
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Tab 3: CloudEvents & Webhooks */}
        <TabsContent value="webhooks" className="mt-4 flex flex-col gap-4">
          <Card>
            <CardHeader>
              <CardTitle className="text-base">CloudEvents 1.0 Delivery Network & OWASP SSRF Guard</CardTitle>
              <CardDescription className="text-xs">
                HMAC-SHA256 signature verification over raw request body. Drop destinations on loopback (127.0.0.1) and private RFC 1918 ranges.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="rounded-lg border p-4 bg-muted/20">
                <div className="flex items-center justify-between">
                  <div>
                    <h4 className="font-medium text-sm">Test CloudEvent Dispatch (Check-in Event)</h4>
                    <p className="text-xs text-muted-foreground">Dispatches signed CloudEvent 1.0 envelope to configured webhook endpoint.</p>
                  </div>
                  {data?.apps?.[0] && (
                    <Button
                      size="sm"
                      onClick={() => testWebhookMutation.mutate({ appId: data.apps[0].id })}
                      disabled={testWebhookMutation.isPending}
                    >
                      <Send className="mr-1 h-3.5 w-3.5" />
                      Dispatch Event
                    </Button>
                  )}
                </div>
              </div>

              <div className="border rounded-lg p-4">
                <h4 className="text-xs font-bold text-muted-foreground uppercase tracking-wider mb-2">SSRF Protection Rules</h4>
                <ul className="text-xs space-y-1 text-muted-foreground list-disc pl-5">
                  <li>HTTPS mandatory for all partner production endpoints.</li>
                  <li>Drop loopback addresses (<code className="font-mono text-rose-600">127.0.0.1/8</code>, <code className="font-mono text-rose-600">::1</code>).</li>
                  <li>Drop RFC 1918 private subnets (<code className="font-mono text-rose-600">10.0.0.0/8</code>, <code className="font-mono text-rose-600">172.16.0.0/12</code>, <code className="font-mono text-rose-600">192.168.0.0/16</code>).</li>
                  <li>Drop AWS/Cloud link-local metadata (<code className="font-mono text-rose-600">169.254.169.254</code>).</li>
                </ul>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Tab 4: Hardware Gateway & Lock Safety */}
        <TabsContent value="hardware" className="mt-4 flex flex-col gap-4">
          <Card>
            <CardHeader>
              <CardTitle className="text-base">Door Lock Physical Safety Invariants</CardTitle>
              <CardDescription className="text-xs">
                Guaranteed fourfold verification: active stay status (IN_HOUSE), room match, guest identity & current time window.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid gap-3 md:grid-cols-2">
                {data?.bridges?.map((b: any) => (
                  <div key={b.id} className="rounded-lg border p-3 flex flex-col justify-between">
                    <div>
                      <div className="flex items-center justify-between">
                        <span className="font-semibold text-sm">{b.bridgeType}</span>
                        <Badge variant="outline" className="border-emerald-500 text-emerald-600 text-xs">Healthy</Badge>
                      </div>
                      <p className="text-xs text-muted-foreground mt-1">Firmware: {b.firmwareVersion}</p>
                      <p className="text-[10px] font-mono text-muted-foreground mt-1 truncate">mTLS: {b.mtlsClientCertFingerprint}</p>
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Tab 5: Multi-Ledger Billing */}
        <TabsContent value="ledgers" className="mt-4 flex flex-col gap-4">
          <Card>
            <CardHeader>
              <CardTitle className="text-base">Five-Ledger Financial Segregation</CardTitle>
              <CardDescription className="text-xs">
                Platform SaaS revenue and partner marketplace commissions are isolated from guest room folio ledgers.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid gap-4 md:grid-cols-2">
                <div className="rounded-lg border p-4 bg-muted/10">
                  <div className="text-xs text-muted-foreground">Guest Room Folio Ledger</div>
                  <div className="text-2xl font-bold mt-1">€{((data?.ledgers?.guestRevenue || 0) / 100).toFixed(2)}</div>
                  <p className="text-xs text-muted-foreground mt-1">Protected guest hospitality revenue.</p>
                </div>

                <div className="rounded-lg border p-4 bg-muted/10">
                  <div className="text-xs text-muted-foreground">Marketplace App Subscription Ledger</div>
                  <div className="text-2xl font-bold mt-1">€{((data?.ledgers?.marketplaceRevenue || 0) / 100).toFixed(2)}</div>
                  <p className="text-xs text-muted-foreground mt-1">Software subscription charges.</p>
                </div>
              </div>

              {Boolean(data?.ledgers?.partnerSettlements?.length) && (
                <div className="border rounded-lg p-4">
                  <h4 className="text-xs font-bold text-muted-foreground uppercase tracking-wider mb-2">Partner 80/20 Settlement Statements</h4>
                  <div className="space-y-2">
                    {data?.ledgers?.partnerSettlements?.map((s: any) => (
                      <div key={s.id} className="flex justify-between items-center text-xs border-b pb-2">
                        <div>
                          <span className="font-semibold">{s.periodStart} to {s.periodEnd}</span>
                          <span className="ml-2 text-muted-foreground">Gross: €{(s.grossSubscriptionCents / 100).toFixed(2)}</span>
                        </div>
                        <div className="flex items-center gap-3">
                          <span className="text-emerald-600 font-semibold">Partner (80%): €{(s.partnerShareCents / 100).toFixed(2)}</span>
                          <span className="text-blue-600">Platform (20%): €{(s.platformFeeCents / 100).toFixed(2)}</span>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        {/* Tab 6: AI Agent Sandbox */}
        <TabsContent value="ai" className="mt-4 flex flex-col gap-4">
          <Card>
            <CardHeader>
              <CardTitle className="text-base">AI Agent Safety Sandbox & Human Approval Gate</CardTitle>
              <CardDescription className="text-xs">
                Financial rate modifications or booking cancellations require explicit human authorization before execution.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              {data?.pendingApprovals?.length === 0 ? (
                <div className="text-center py-6 text-xs text-muted-foreground">
                  No pending AI approvals. All agent actions are within safe policy limits.
                </div>
              ) : (
                <div className="space-y-3">
                  {data?.pendingApprovals?.map((req: any) => (
                    <div key={req.id} className="rounded-lg border p-4 flex flex-col justify-between gap-2 md:flex-row md:items-center">
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="font-semibold text-sm">{req.toolName}</span>
                          <Badge variant="outline" className="border-amber-500 text-amber-600 text-xs">Awaiting Human Authorization</Badge>
                        </div>
                        <p className="text-xs text-muted-foreground mt-1">Requested by: {req.requestedByAgentId}</p>
                        <pre className="text-[10px] bg-muted/40 p-2 rounded mt-2">{JSON.stringify(req.toolArguments, null, 2)}</pre>
                      </div>
                      <div className="flex gap-2">
                        <Button
                          size="sm"
                          variant="destructive"
                          onClick={() => aiApprovalMutation.mutate({ approvalId: req.id, action: 'REJECT' })}
                          disabled={aiApprovalMutation.isPending}
                        >
                          Reject
                        </Button>
                        <Button
                          size="sm"
                          onClick={() => aiApprovalMutation.mutate({ approvalId: req.id, action: 'APPROVE' })}
                          disabled={aiApprovalMutation.isPending}
                        >
                          Approve
                        </Button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        {/* Tab 7: Emergency Kill Switches */}
        <TabsContent value="emergency" className="mt-4 flex flex-col gap-4">
          <Card className="border-rose-500/30">
            <CardHeader>
              <CardTitle className="text-base text-rose-600 flex items-center gap-2">
                <Flame className="h-4 w-4" />
                Emergency Platform Kill-Switches
              </CardTitle>
              <CardDescription className="text-xs">
                Immediate platform-wide application pause, developer suspension, or tenant-level installation revocation.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid gap-3 md:grid-cols-2">
                {data?.apps?.map((app: any) => (
                  <div key={app.id} className="flex justify-between items-center rounded-lg border p-3">
                    <div>
                      <span className="font-semibold text-sm">{app.name}</span>
                      <p className="text-xs text-muted-foreground">ID: {app.id}</p>
                    </div>
                    <Button
                      size="sm"
                      variant="destructive"
                      onClick={() => emergencyMutation.mutate({
                        action: 'PAUSE_APPLICATION',
                        targetId: app.id,
                        reason: 'Security breach containment drill'
                      })}
                      disabled={emergencyMutation.isPending}
                    >
                      Emergency Pause
                    </Button>
                  </div>
                ))}
              </div>

              {Boolean(data?.emergencyLogs?.length) && (
                <div className="border-t pt-4">
                  <h4 className="text-xs font-bold text-muted-foreground uppercase tracking-wider mb-2">Emergency Audit Logs</h4>
                  <div className="space-y-2">
                    {data?.emergencyLogs?.map((log: any) => (
                      <div key={log.id} className="text-xs border rounded p-2 flex justify-between items-center">
                        <div>
                          <Badge variant="destructive" className="mr-2 text-[10px]">{log.action}</Badge>
                          <span>Target: {log.targetId} — {log.reason}</span>
                        </div>
                        <span className="text-muted-foreground text-[10px]">{new Date(log.timestamp).toLocaleTimeString()}</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}
