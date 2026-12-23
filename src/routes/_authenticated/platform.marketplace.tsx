// AI HOTEL OS — PHASE 18
// Marketplace Admin Command Center
// Reviews, Sandboxes, Publisher Verification, Catalog Moderation, Suspensions & Settlements

import { createFileRoute } from '@tanstack/react-router';
import { useState } from 'react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import {
  ShoppingBag,
  ShieldCheck,
  AlertTriangle,
  Building2,
  DollarSign,
  Terminal,
  Activity,
  CheckCircle2,
  XCircle,
  Eye,
  Lock,
  RefreshCw,
  Search,
  Sparkles,
} from 'lucide-react';

export const Route = createFileRoute('/_authenticated/platform/marketplace')({
  component: MarketplaceAdminCommandCenterPage,
});

interface AppItem {
  id: string;
  name: string;
  publisher: string;
  version: string;
  category: string;
  status: 'PENDING_REVIEW' | 'VERIFIED' | 'SUSPENDED';
  badge: 'OFFICIAL' | 'CERTIFIED' | 'COMMUNITY';
  riskScore: number;
}

const INITIAL_APPS: AppItem[] = [
  {
    id: 'app_hotel_operations_insights',
    name: 'Hotel Operations Insights',
    publisher: 'HotelJoy Official',
    version: '1.0.0',
    category: 'Analytics & Operations',
    status: 'VERIFIED',
    badge: 'OFFICIAL',
    riskScore: 0,
  },
  {
    id: 'app_hyperguest_smart_lock',
    name: 'Dormakaba & Salto Key Bridge',
    publisher: 'HyperGuest Connectivity Labs',
    version: '2.1.0',
    category: 'IoT & Hardware',
    status: 'VERIFIED',
    badge: 'CERTIFIED',
    riskScore: 12,
  },
  {
    id: 'app_guest_messaging_agent',
    name: 'GuestFlow Concierge Bot',
    publisher: 'OmniHospitality Inc',
    version: '1.4.0',
    category: 'Guest Messaging',
    status: 'PENDING_REVIEW',
    badge: 'COMMUNITY',
    riskScore: 24,
  },
];

function MarketplaceAdminCommandCenterPage() {
  const [activeTab, setActiveTab] = useState('catalog');
  const [apps, setApps] = useState<AppItem[]>(INITIAL_APPS);
  const [suspensionLevel, setSuspensionLevel] = useState('LEVEL_1_WARNING');

  const handleApprove = (appId: string) => {
    setApps((prev) =>
      prev.map((a) => (a.id === appId ? { ...a, status: 'VERIFIED' } : a))
    );
    toast.success(`Application ${appId} approved for global marketplace listing.`);
  };

  const handleSuspend = (appId: string) => {
    setApps((prev) =>
      prev.map((a) => (a.id === appId ? { ...a, status: 'SUSPENDED' } : a))
    );
    toast.warning(`Application ${appId} suspended under ${suspensionLevel}. PMS isolated.`);
  };

  return (
    <div className="p-6 space-y-6 max-w-7xl mx-auto">
      {/* Header */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 border-b pb-5">
        <div>
          <div className="flex items-center gap-2">
            <ShoppingBag className="w-8 h-8 text-primary" />
            <h1 className="text-3xl font-bold tracking-tight">Marketplace & Developer Ecosystem</h1>
            <Badge variant="outline" className="border-primary text-primary">
              Phase 18 Control Tower
            </Badge>
          </div>
          <p className="text-muted-foreground mt-1">
            Global governance for hospitality integrations, developer sandboxes, security verifications, and revenue settlements.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <Badge variant="secondary" className="px-3 py-1 flex items-center gap-1.5">
            <Lock className="w-3.5 h-3.5 text-emerald-500" />
            <span>Zero-OTA ARI Tamper Boundary Active</span>
          </Badge>
          <Button variant="outline" size="sm" onClick={() => toast.info('Catalog cache invalidated.')}>
            <RefreshCw className="w-4 h-4 mr-1.5" />
            Refresh
          </Button>
        </div>
      </div>

      {/* KPI Overview */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium">Published Apps</CardTitle>
            <ShoppingBag className="w-4 h-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">142</div>
            <p className="text-xs text-muted-foreground mt-1">Across 18 enterprise categories</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium">Verified Publishers</CardTitle>
            <ShieldCheck className="w-4 h-4 text-emerald-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">87</div>
            <p className="text-xs text-muted-foreground mt-1">100% MFA & D-U-N-S enforced</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium">Active Hotel Installs</CardTitle>
            <Building2 className="w-4 h-4 text-blue-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">1,840</div>
            <p className="text-xs text-muted-foreground mt-1">Across 320 hotel properties</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium">Settlement Volume (Gross)</CardTitle>
            <DollarSign className="w-4 h-4 text-amber-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">$348,200</div>
            <p className="text-xs text-muted-foreground mt-1">80/20 platform split ($69,640 net rev)</p>
          </CardContent>
        </Card>
      </div>

      {/* Tabs */}
      <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-4">
        <TabsList className="grid grid-cols-2 md:grid-cols-4 w-full md:w-auto">
          <TabsTrigger value="catalog">App Catalog & Review</TabsTrigger>
          <TabsTrigger value="governance">Security & Isolation</TabsTrigger>
          <TabsTrigger value="settlements">Commerce & Payouts</TabsTrigger>
          <TabsTrigger value="assistant">Marketplace AI Copilot</TabsTrigger>
        </TabsList>

        {/* Tab 1: Catalog & Review */}
        <TabsContent value="catalog" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Catalog Applications & Security Reviews</CardTitle>
              <CardDescription>
                Review versioned manifests, static scan results, and sandboxed test coverage before public catalog release.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="divide-y border rounded-lg">
                {apps.map((app) => (
                  <div key={app.id} className="p-4 flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
                    <div className="space-y-1">
                      <div className="flex items-center gap-2">
                        <span className="font-semibold text-base">{app.name}</span>
                        <Badge variant="outline">{app.version}</Badge>
                        <Badge
                          variant={
                            app.status === 'VERIFIED'
                              ? 'default'
                              : app.status === 'PENDING_REVIEW'
                              ? 'secondary'
                              : 'destructive'
                          }
                        >
                          {app.status}
                        </Badge>
                        <Badge variant="outline" className="text-xs text-blue-600 border-blue-400">
                          {app.badge}
                        </Badge>
                      </div>
                      <p className="text-sm text-muted-foreground">
                        Publisher: <span className="font-medium text-foreground">{app.publisher}</span> · Category: {app.category}
                      </p>
                      <div className="flex items-center gap-4 text-xs text-muted-foreground pt-1">
                        <span>Risk Score: {app.riskScore}/100</span>
                        <span>Zero Direct DB Access: Verified</span>
                        <span>UI Iframe CSP: Strict Sandboxed</span>
                      </div>
                    </div>

                    <div className="flex items-center gap-2">
                      {app.status === 'PENDING_REVIEW' && (
                        <Button size="sm" onClick={() => handleApprove(app.id)}>
                          <CheckCircle2 className="w-4 h-4 mr-1 text-emerald-500" />
                          Approve Release
                        </Button>
                      )}
                      {app.status === 'VERIFIED' && (
                        <Button
                          size="sm"
                          variant="destructive"
                          onClick={() => handleSuspend(app.id)}
                        >
                          <AlertTriangle className="w-4 h-4 mr-1" />
                          Suspend App
                        </Button>
                      )}
                      <Button size="sm" variant="outline">
                        <Eye className="w-4 h-4 mr-1" />
                        Inspect Manifest
                      </Button>
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Tab 2: Security & Isolation */}
        <TabsContent value="governance" className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <ShieldCheck className="w-5 h-5 text-emerald-500" />
                  Phase 2 First-Party Channel Manager Isolation
                </CardTitle>
                <CardDescription>
                  Enforces strict boundary preventing marketplace apps from modifying live OTA rates, availability, or inventory.
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-3">
                <div className="p-3 bg-muted rounded-md text-sm space-y-1">
                  <div className="font-semibold text-foreground">Authoritative Channel Manager Protection</div>
                  <p className="text-xs text-muted-foreground">
                    OTA connections (Booking.com, Expedia, Airbnb, Agoda, Go-MMT) are managed exclusively by Phase 2.
                    Any manifest requesting <code className="text-red-600 bg-red-50 px-1 py-0.5 rounded">hotel.ota.ari.write</code> is rejected at static analysis.
                  </p>
                </div>
                <div className="flex items-center justify-between text-sm py-1 border-b">
                  <span>Rejected ARI Manifest Submissions:</span>
                  <span className="font-semibold text-emerald-600">0 Violations Active</span>
                </div>
                <div className="flex items-center justify-between text-sm py-1 border-b">
                  <span>Database Direct Access Block:</span>
                  <span className="font-semibold text-emerald-600">100% Enforced</span>
                </div>
                <div className="flex items-center justify-between text-sm py-1">
                  <span>Iframe PostMessage Validation:</span>
                  <span className="font-semibold text-emerald-600">Origin Allowlisted</span>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <AlertTriangle className="w-5 h-5 text-amber-500" />
                  Emergency Suspension Control
                </CardTitle>
                <CardDescription>
                  Circuit breakers instantly isolate malfunctioning third-party integrations from PMS and core hotel systems.
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div>
                  <label className="text-xs font-semibold text-muted-foreground uppercase">
                    Select Emergency Level:
                  </label>
                  <select
                    className="w-full mt-1.5 p-2 border rounded-md text-sm bg-background"
                    value={suspensionLevel}
                    onChange={(e) => setSuspensionLevel(e.target.value)}
                  >
                    <option value="LEVEL_1_WARNING">Level 1: Telemetry Warning (No Throttling)</option>
                    <option value="LEVEL_2_THROTTLED">Level 2: Strict Rate Limiting (50 req/min)</option>
                    <option value="LEVEL_3_APP_SUSPENDED">Level 3: App Suspended (Revoke Token & Webhooks)</option>
                    <option value="LEVEL_4_PUBLISHER_BANNED">Level 4: Publisher Banned (Terminate All Apps)</option>
                  </select>
                </div>

                <div className="p-3 bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-900 rounded-md text-xs text-amber-800 dark:text-amber-300">
                  Suspension actions are broadcasted immediately via edge cache revocation. PMS core operations remain unaffected.
                </div>
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        {/* Tab 3: Commerce & Payouts */}
        <TabsContent value="settlements" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Marketplace Revenue Sharing & Settlement Subledger</CardTitle>
              <CardDescription>
                Auditable 80/20 revenue share disbursements, collection gating, and dispute reserves.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="border rounded-lg overflow-hidden">
                <table className="w-full text-sm">
                  <thead className="bg-muted text-muted-foreground font-medium border-b">
                    <tr>
                      <th className="p-3 text-left">Statement Period</th>
                      <th className="p-3 text-left">Publisher</th>
                      <th className="p-3 text-right">Gross Subscriptions</th>
                      <th className="p-3 text-right">Platform Fee (20%)</th>
                      <th className="p-3 text-right">Net Disbursement</th>
                      <th className="p-3 text-center">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y">
                    <tr>
                      <td className="p-3 font-mono text-xs">2026-10-MONTHLY</td>
                      <td className="p-3">HyperGuest Connectivity Labs</td>
                      <td className="p-3 text-right font-mono">$12,400.00</td>
                      <td className="p-3 text-right font-mono text-muted-foreground">$2,480.00</td>
                      <td className="p-3 text-right font-mono font-semibold text-emerald-600">$9,920.00</td>
                      <td className="p-3 text-center">
                        <Badge variant="outline" className="text-emerald-600 border-emerald-400">
                          DISBURSED
                        </Badge>
                      </td>
                    </tr>
                    <tr>
                      <td className="p-3 font-mono text-xs">2026-10-MONTHLY</td>
                      <td className="p-3">OmniHospitality Inc</td>
                      <td className="p-3 text-right font-mono">$8,500.00</td>
                      <td className="p-3 text-right font-mono text-muted-foreground">$1,700.00</td>
                      <td className="p-3 text-right font-mono font-semibold text-emerald-600">$6,800.00</td>
                      <td className="p-3 text-center">
                        <Badge variant="outline" className="text-emerald-600 border-emerald-400">
                          DISBURSED
                        </Badge>
                      </td>
                    </tr>
                  </tbody>
                </table>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Tab 4: AI Copilot */}
        <TabsContent value="assistant" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Sparkles className="w-5 h-5 text-indigo-500" />
                Phase 18 Marketplace AI Assistant
              </CardTitle>
              <CardDescription>
                14 specialized bounded agents providing manifest validation, security reviews, and developer diagnostics.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                <div className="p-3 border rounded-lg space-y-1">
                  <div className="text-sm font-semibold">Security Review Assistant</div>
                  <p className="text-xs text-muted-foreground">Scans third-party manifests for overly broad scopes and OTA ARI intrusion attempts.</p>
                </div>
                <div className="p-3 border rounded-lg space-y-1">
                  <div className="text-sm font-semibold">Compatibility Advisor</div>
                  <p className="text-xs text-muted-foreground">Checks hotel PMS release versions, regional constraints, and required modules.</p>
                </div>
                <div className="p-3 border rounded-lg space-y-1">
                  <div className="text-sm font-semibold">Settlement Reconciler</div>
                  <p className="text-xs text-muted-foreground">Verifies integer arithmetic across billing line items and refunds.</p>
                </div>
              </div>

              <div className="p-4 bg-muted rounded-lg text-sm space-y-2">
                <div className="font-semibold text-foreground">AI Governance Invariant</div>
                <p className="text-xs text-muted-foreground">
                  All assistant actions are draft-only. AI can propose recommendations, generate test scenarios, and analyze telemetry, but cannot publish apps, disburse funds, or grant OAuth scopes without human administrator approval.
                </p>
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}
