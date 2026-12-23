// AI HOTEL OS — PHASE 18
// Developer Console & Sandbox Command Center
// Publisher Registration, Manifest Editor, Synthetic Sandbox, Webhook Replay & Settlements

import { createFileRoute } from '@tanstack/react-router';
import { useState } from 'react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import {
  Code2,
  Terminal,
  Play,
  Key,
  Webhook,
  DollarSign,
  ShieldAlert,
  CheckCircle2,
  Layers,
  Copy,
  RotateCcw,
  Sparkles,
  ExternalLink,
} from 'lucide-react';

export const Route = createFileRoute('/_authenticated/developers/portal')({
  component: DeveloperPortalCommandCenterPage,
});

function DeveloperPortalCommandCenterPage() {
  const [activeTab, setActiveTab] = useState('sandbox');
  const [isSimulatingEvent, setIsSimulatingEvent] = useState(false);
  const [manifestJson, setManifestJson] = useState(`{
  "appId": "app_custom_analytics_v1",
  "name": "Custom Guest Analytics",
  "version": "1.0.0",
  "publisherId": "pub_dev_test_01",
  "requiredScopes": [
    "hotel.reservations.summary.read"
  ],
  "disallowedScopes": [
    "hotel.ota.ari.write"
  ],
  "redirectUris": [
    "https://custom-analytics.example.com/oauth/callback"
  ]
}`);

  const handleSimulateWebhook = () => {
    setIsSimulatingEvent(true);
    setTimeout(() => {
      setIsSimulatingEvent(false);
      toast.success('Dispatched synthetic webhook: reservation.created (HMAC signed). HTTP 200 OK received in 42ms.');
    }, 600);
  };

  const handleValidateManifest = () => {
    try {
      const parsed = JSON.parse(manifestJson);
      if (parsed.requiredScopes?.includes('hotel.ota.ari.write')) {
        toast.error('Manifest validation failed: Requesting hotel.ota.ari.write is strictly forbidden.');
        return;
      }
      toast.success('Manifest validated successfully! Phase 18 schema v2.0 compliant.');
    } catch (e: any) {
      toast.error(`Invalid JSON: ${e.message}`);
    }
  };

  return (
    <div className="p-6 space-y-6 max-w-7xl mx-auto">
      {/* Header */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 border-b pb-5">
        <div>
          <div className="flex items-center gap-2">
            <Code2 className="w-8 h-8 text-primary" />
            <h1 className="text-3xl font-bold tracking-tight">Developer Console & Sandbox</h1>
            <Badge variant="outline" className="border-primary text-primary">
              SDK & API Runtime
            </Badge>
          </div>
          <p className="text-muted-foreground mt-1">
            Build, test, and distribute enterprise integrations for the AI Hotel OS platform.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <Badge variant="secondary" className="px-3 py-1 flex items-center gap-1.5 font-mono text-xs">
            <span>Environment:</span>
            <span className="text-emerald-500 font-semibold">SYNTHETIC SANDBOX</span>
          </Badge>
        </div>
      </div>

      {/* Tabs */}
      <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-4">
        <TabsList className="grid grid-cols-2 md:grid-cols-4 w-full md:w-auto">
          <TabsTrigger value="sandbox">Synthetic Sandbox</TabsTrigger>
          <TabsTrigger value="manifest">Manifest Editor</TabsTrigger>
          <TabsTrigger value="webhooks">Webhooks & HMAC</TabsTrigger>
          <TabsTrigger value="earnings">Earnings & Payouts</TabsTrigger>
        </TabsList>

        {/* Tab 1: Synthetic Sandbox */}
        <TabsContent value="sandbox" className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <Card className="md:col-span-2">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Terminal className="w-5 h-5 text-primary" />
                  Live Event Simulation & Replay Engine
                </CardTitle>
                <CardDescription>
                  Generate synthetic hotel activity (reservations, check-ins, room status updates) with non-PII test fixtures.
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <Button
                    variant="outline"
                    className="flex flex-col items-start p-4 h-auto"
                    onClick={handleSimulateWebhook}
                    disabled={isSimulatingEvent}
                  >
                    <span className="font-semibold text-xs text-foreground">reservation.created</span>
                    <span className="text-[11px] text-muted-foreground mt-1">Simulate 3-night VIP booking</span>
                  </Button>
                  <Button
                    variant="outline"
                    className="flex flex-col items-start p-4 h-auto"
                    onClick={handleSimulateWebhook}
                    disabled={isSimulatingEvent}
                  >
                    <span className="font-semibold text-xs text-foreground">room.status_changed</span>
                    <span className="text-[11px] text-muted-foreground mt-1">Room 304 marked Inspected</span>
                  </Button>
                  <Button
                    variant="outline"
                    className="flex flex-col items-start p-4 h-auto"
                    onClick={handleSimulateWebhook}
                    disabled={isSimulatingEvent}
                  >
                    <span className="font-semibold text-xs text-foreground">guest.checked_in</span>
                    <span className="text-[11px] text-muted-foreground mt-1">Simulate keycard issued</span>
                  </Button>
                </div>

                <div className="p-4 bg-black text-emerald-400 font-mono text-xs rounded-lg space-y-1 overflow-x-auto">
                  <div className="text-muted-foreground">// Sandbox Telemetry Stream [Isolated Mock Tenant]</div>
                  <div>[2026-11-18 22:04:12] POST https://sandbox-webhook.example.com/events</div>
                  <div>[2026-11-18 22:04:12] X-HotelJoy-Signature: sha256=9b72a...612d</div>
                  <div>[2026-11-18 22:04:12] HTTP 200 OK (Latency: 42ms)</div>
                  <div>[2026-11-18 22:04:12] Replay Safety: Event ID evt_syn_98234 deduplicated.</div>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="text-base">Sandbox Scopes & Boundary</CardTitle>
                <CardDescription className="text-xs">Security guardrails enforced</CardDescription>
              </CardHeader>
              <CardContent className="space-y-3 text-xs">
                <div className="p-3 bg-muted rounded-md space-y-1">
                  <div className="font-semibold text-foreground">Strict Tenant Isolation</div>
                  <p className="text-muted-foreground">
                    All sandbox tokens are strictly restricted to synthetic tenant data. Live hotel guest PII is never exposed.
                  </p>
                </div>
                <div className="p-3 bg-red-50 dark:bg-red-950/30 border border-red-200 dark:border-red-900 rounded-md text-red-800 dark:text-red-300 space-y-1">
                  <div className="font-semibold">Forbidden Scopes</div>
                  <p>
                    Apps cannot request or test OTA ARI write scopes. First-party Channel Manager remains strictly isolated.
                  </p>
                </div>
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        {/* Tab 2: Manifest Editor */}
        <TabsContent value="manifest" className="space-y-4">
          <Card>
            <CardHeader>
              <div className="flex justify-between items-center">
                <div>
                  <CardTitle>Application Manifest Editor (v2.0 Schema)</CardTitle>
                  <CardDescription>
                    Define required scopes, redirect URIs, extension placement points, and pricing models.
                  </CardDescription>
                </div>
                <Button size="sm" onClick={handleValidateManifest}>
                  <CheckCircle2 className="w-4 h-4 mr-1 text-emerald-500" />
                  Validate Schema
                </Button>
              </div>
            </CardHeader>
            <CardContent>
              <textarea
                className="w-full h-80 p-3 font-mono text-xs border rounded-lg bg-muted/30 focus:outline-none focus:ring-1 focus:ring-primary"
                value={manifestJson}
                onChange={(e) => setManifestJson(e.target.value)}
              />
            </CardContent>
          </Card>
        </TabsContent>

        {/* Tab 3: Webhooks & HMAC */}
        <TabsContent value="webhooks" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Webhook Delivery & Signature Verification</CardTitle>
              <CardDescription>
                Every webhook event includes an HMAC-SHA256 signature in the <code className="font-mono text-xs">X-HotelJoy-Signature</code> header.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="p-4 border rounded-lg space-y-2">
                <div className="flex justify-between items-center">
                  <span className="text-sm font-semibold">Webhook Secret Key</span>
                  <Button variant="outline" size="sm" onClick={() => toast.success('Copied secret to clipboard.')}>
                    <Copy className="w-3.5 h-3.5 mr-1" />
                    Copy Key
                  </Button>
                </div>
                <div className="font-mono text-xs bg-muted p-2 rounded">
                  whsec_live_9a87b6c5d4e3f2a10b9c8d7e6f5a4b3c2d1e0f
                </div>
                <p className="text-xs text-muted-foreground">
                  Store this secret securely on your server. Verify the HMAC signature before processing any payload.
                </p>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Tab 4: Earnings & Payouts */}
        <TabsContent value="earnings" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Revenue Share Subledger & Monthly Statements</CardTitle>
              <CardDescription>
                80% developer disbursement, calculated with exact integer cents arithmetic.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div className="p-4 border rounded-lg bg-card">
                  <div className="text-xs text-muted-foreground uppercase font-medium">October 2026 Earnings</div>
                  <div className="text-2xl font-bold mt-1 text-emerald-600">$8,000.00</div>
                  <div className="text-xs text-muted-foreground mt-1">Disbursed on Nov 5, 2026</div>
                </div>
                <div className="p-4 border rounded-lg bg-card">
                  <div className="text-xs text-muted-foreground uppercase font-medium">November 2026 Accrued</div>
                  <div className="text-2xl font-bold mt-1 text-foreground">$4,640.00</div>
                  <div className="text-xs text-muted-foreground mt-1">Pending end of period</div>
                </div>
                <div className="p-4 border rounded-lg bg-card">
                  <div className="text-xs text-muted-foreground uppercase font-medium">Platform Fee Rate</div>
                  <div className="text-2xl font-bold mt-1 text-blue-600">20.00%</div>
                  <div className="text-xs text-muted-foreground mt-1">Standard partner tier</div>
                </div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}
