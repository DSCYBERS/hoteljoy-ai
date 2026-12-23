// AI HOTEL OS — PHASE 16
// Global Hotel Fleet Operations, AI Customer Success & Autonomous Support Cloud
// Fleet Command Center: Multi-Property Telemetry, Onboarding Factory, Integration Health & Self-Healing

import { createFileRoute } from '@tanstack/react-router';
import { useState } from 'react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import {
  Activity,
  Layers,
  Server,
  Zap,
  ShieldCheck,
  AlertTriangle,
  PlayCircle,
  RefreshCw,
  Cpu,
  BarChart3,
  CheckCircle2,
  XCircle,
  RotateCcw,
  Sliders,
  DollarSign,
  TrendingUp,
} from 'lucide-react';

export const Route = createFileRoute('/_authenticated/platform/operations')({
  component: FleetOperationsCommandCenterPage,
});

function FleetOperationsCommandCenterPage() {
  const [activeTab, setActiveTab] = useState('telemetry');
  const [circuitBreakerState, setCircuitBreakerState] = useState<'CLOSED' | 'HALF_OPEN' | 'OPEN'>('CLOSED');
  const [selectedRunbook, setSelectedRunbook] = useState('RBK_L1_RESTART_WORKER');
  const [remediationLog, setRemediationLog] = useState<string[]>([
    'System ready. Autonomous self-healing initialized in bounded mode (L0-L3).',
  ]);
  const [isSimulating, setIsSimulating] = useState(false);

  const handleTripCircuit = () => {
    setCircuitBreakerState('OPEN');
    toast.error('Circuit Breaker Tripped', {
      description: 'Booking.com OTA connector tripped to OPEN. Outbound ARI paused.',
    });
  };

  const handleResetCircuit = () => {
    setCircuitBreakerState('HALF_OPEN');
    toast.info('Circuit Breaker Reset', {
      description: 'Reset to HALF_OPEN probe state. Testing upstream connectivity.',
    });
  };

  const handleRunRemediation = (riskLevel: string) => {
    if (riskLevel === 'L4') {
      toast.error('SECURITY VIOLATION (L4 PROHIBITED)', {
        description: 'Autonomous financial refunds and rate mutations are strictly prohibited by platform invariants.',
      });
      setRemediationLog((prev) => [
        `[${new Date().toLocaleTimeString()}] BLOCKED L4 Action: Prohibited autonomous mutation rejected by safety controller.`,
        ...prev,
      ]);
      return;
    }

    setIsSimulating(true);
    setTimeout(() => {
      setIsSimulating(false);
      const isL2 = riskLevel === 'L2';
      setRemediationLog((prev) => [
        `[${new Date().toLocaleTimeString()}] Executed ${selectedRunbook} (${riskLevel}): ${
          isL2 ? 'Supervisor approval verified. Target worker healthy.' : 'Autonomous execution succeeded.'
        }`,
        `[${new Date().toLocaleTimeString()}] Pre-flight simulation validated. Rollback snapshot created.`,
        ...prev,
      ]);
      toast.success('Runbook Executed Successfully', {
        description: `${selectedRunbook} completed. Rollback snapshot verified.`,
      });
    }, 600);
  };

  return (
    <div className="flex-1 space-y-6 p-8 pt-6">
      <div className="flex items-center justify-between">
        <div>
          <div className="flex items-center gap-3">
            <h2 className="text-3xl font-bold tracking-tight">Fleet Operations Command Center</h2>
            <Badge variant="outline" className="bg-emerald-500/10 text-emerald-500 border-emerald-500/20">
              Fleet Health: 96.4%
            </Badge>
            <Badge variant="outline" className="bg-blue-500/10 text-blue-500 border-blue-500/20">
              Phase 16 Cloud Control
            </Badge>
          </div>
          <p className="text-muted-foreground mt-1">
            Global multi-tenant operations, automated hotel onboarding factory, integration health signals & bounded self-healing.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="outline" size="sm" onClick={() => toast.info('Refreshed fleet telemetry signals')}>
            <RefreshCw className="mr-2 h-4 w-4" />
            Refresh Telemetry
          </Button>
        </div>
      </div>

      <div className="grid gap-4 md:grid-cols-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Active Properties</CardTitle>
            <Server className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">142</div>
            <p className="text-xs text-muted-foreground mt-1">+12 onboarding in progress</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">P95 Fleet Latency</CardTitle>
            <Activity className="h-4 w-4 text-emerald-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">164 ms</div>
            <p className="text-xs text-emerald-500 mt-1">Within target SLO (&lt;200ms)</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Connector Health</CardTitle>
            <Zap className="h-4 w-4 text-blue-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">99.92%</div>
            <p className="text-xs text-muted-foreground mt-1">1 connector in HALF_OPEN</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Active Self-Healing Runs</CardTitle>
            <ShieldCheck className="h-4 w-4 text-purple-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">3 L1 / 0 L2</div>
            <p className="text-xs text-muted-foreground mt-1">0 active P1 escalations</p>
          </CardContent>
        </Card>
      </div>

      <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-4">
        <TabsList className="grid w-full grid-cols-4">
          <TabsTrigger value="telemetry">Multi-Property Telemetry</TabsTrigger>
          <TabsTrigger value="onboarding">Onboarding Factory</TabsTrigger>
          <TabsTrigger value="integrations">Integration Operations</TabsTrigger>
          <TabsTrigger value="self-healing">Deterministic Self-Healing</TabsTrigger>
        </TabsList>

        <TabsContent value="telemetry" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Fleet Property Telemetry & Composite Scoring</CardTitle>
              <CardDescription>
                Real-time signals ingested across Latency (35%), Error Rate (35%), Sync Lag (15%), and IoT Connectivity (15%).
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-3">
                {[
                  { name: 'Grand Palace Resort & Spa (Miami)', region: 'US-EAST', score: 98, latency: '142ms', errors: '0.002%', sync: '0.4s', status: 'HEALTHY' },
                  { name: 'The Azure Waterfront Boutique (Zurich)', region: 'EU-WEST', score: 94, latency: '185ms', errors: '0.008%', sync: '0.8s', status: 'HEALTHY' },
                  { name: 'Skyline Transit Hotel (Tokyo)', region: 'APAC-EAST', score: 86, latency: '310ms', errors: '0.015%', sync: '3.2s', status: 'WARNING' },
                  { name: 'Sunset Mountain Lodge (Aspen)', region: 'US-WEST', score: 99, latency: '115ms', errors: '0.000%', sync: '0.2s', status: 'HEALTHY' },
                ].map((item, i) => (
                  <div key={i} className="flex items-center justify-between p-3 rounded-lg border bg-card/50">
                    <div>
                      <div className="font-semibold">{item.name}</div>
                      <div className="text-xs text-muted-foreground">Region: {item.region} | Latency: {item.latency} | Errors: {item.errors} | Sync Lag: {item.sync}</div>
                    </div>
                    <div className="flex items-center gap-3">
                      <div className="text-right">
                        <div className="text-sm font-bold">{item.score}/100</div>
                        <div className="text-xs text-muted-foreground">Score</div>
                      </div>
                      <Badge variant="outline" className={item.status === 'HEALTHY' ? 'bg-emerald-500/10 text-emerald-500' : 'bg-amber-500/10 text-amber-500'}>
                        {item.status}
                      </Badge>
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="onboarding" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Hotel Implementation & Onboarding Factory</CardTitle>
              <CardDescription>
                Phase 15 Verification Gating: Properties remain blocked from live activation until verified by Phase 15 Authority.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                <div className="p-4 border rounded-lg bg-muted/20">
                  <div className="flex items-center justify-between mb-2">
                    <span className="font-semibold">Boutique Hotel Onboarding Template: Hotel Lumina (San Francisco)</span>
                    <Badge variant="outline" className="bg-blue-500/10 text-blue-500">Progress: 88%</Badge>
                  </div>
                  <div className="grid grid-cols-3 gap-2 text-xs text-muted-foreground mt-2">
                    <div className="flex items-center gap-1 text-emerald-500"><CheckCircle2 className="h-3 w-3" /> Org Hierarchy Setup</div>
                    <div className="flex items-center gap-1 text-emerald-500"><CheckCircle2 className="h-3 w-3" /> Room Topology Mapping</div>
                    <div className="flex items-center gap-1 text-emerald-500"><CheckCircle2 className="h-3 w-3" /> Rate Plans & Policies</div>
                    <div className="flex items-center gap-1 text-emerald-500"><CheckCircle2 className="h-3 w-3" /> Staff MFA Enrollment</div>
                    <div className="flex items-center gap-1 text-emerald-500"><CheckCircle2 className="h-3 w-3" /> Lock Hardware Pairing</div>
                    <div className="flex items-center gap-1 text-emerald-500"><CheckCircle2 className="h-3 w-3" /> OTA ARI Certification</div>
                    <div className="flex items-center gap-1 text-emerald-500"><CheckCircle2 className="h-3 w-3" /> Payment Webhooks Tested</div>
                    <div className="flex items-center gap-1 text-amber-500"><AlertTriangle className="h-3 w-3" /> Staff Certification Quiz</div>
                    <div className="flex items-center gap-1 text-blue-500"><ShieldCheck className="h-3 w-3" /> Phase 15 Gate Clearance</div>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="integrations" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Integration Operations & Circuit Breaker Network</CardTitle>
              <CardDescription>
                Outbound circuit breakers prevent cascade failures when upstream OTA or payment providers degrade.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex items-center justify-between p-4 border rounded-lg">
                <div>
                  <div className="font-semibold">Booking.com Distribution Connector</div>
                  <div className="text-xs text-muted-foreground mt-1">Category: OTA | Consecutive Failures: {circuitBreakerState === 'OPEN' ? 6 : 0}</div>
                </div>
                <div className="flex items-center gap-2">
                  <Badge variant="outline" className={
                    circuitBreakerState === 'CLOSED' ? 'bg-emerald-500/10 text-emerald-500' :
                    circuitBreakerState === 'HALF_OPEN' ? 'bg-amber-500/10 text-amber-500' : 'bg-red-500/10 text-red-500'
                  }>
                    {circuitBreakerState}
                  </Badge>
                  {circuitBreakerState === 'OPEN' ? (
                    <Button size="sm" variant="outline" onClick={handleResetCircuit}>
                      <RotateCcw className="mr-1 h-3.5 w-3.5" />
                      Reset to Half-Open
                    </Button>
                  ) : (
                    <Button size="sm" variant="destructive" onClick={handleTripCircuit}>
                      Manual Trip
                    </Button>
                  )}
                </div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="self-healing" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Deterministic Self-Healing & Runbook Risk Classification</CardTitle>
              <CardDescription>
                Remediation automation strictly bounded by risk levels (L0-L4) with mandatory simulation and rollback plans.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex items-center gap-3">
                <select
                  aria-label="Select Remediation Runbook"
                  value={selectedRunbook}
                  onChange={(e) => setSelectedRunbook(e.target.value)}
                  className="p-2 border rounded-md text-sm bg-background"
                >
                  <option value="RBK_L0_PROBE_DIAGNOSTICS">RBK_L0_PROBE_DIAGNOSTICS (L0 Autonomous Diagnostic)</option>
                  <option value="RBK_L1_RESTART_WORKER">RBK_L1_RESTART_WORKER (L1 Pre-approved Worker Restart)</option>
                  <option value="RBK_L2_RESET_CIRCUIT_BREAKER">RBK_L2_RESET_CIRCUIT_BREAKER (L2 Supervised Reset)</option>
                  <option value="RBK_L4_ISSUE_GUEST_REFUND">RBK_L4_ISSUE_GUEST_REFUND (L4 Prohibited Mutation)</option>
                </select>
                <Button
                  size="sm"
                  disabled={isSimulating}
                  onClick={() => {
                    const level = selectedRunbook.includes('L0') ? 'L0' : selectedRunbook.includes('L1') ? 'L1' : selectedRunbook.includes('L2') ? 'L2' : 'L4';
                    handleRunRemediation(level);
                  }}
                >
                  <PlayCircle className="mr-1.5 h-4 w-4" />
                  Simulate & Execute
                </Button>
              </div>

              <div className="p-3 border rounded-lg bg-muted/40 font-mono text-xs space-y-1 max-h-48 overflow-y-auto">
                {remediationLog.map((log, idx) => (
                  <div key={idx}>{log}</div>
                ))}
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}
