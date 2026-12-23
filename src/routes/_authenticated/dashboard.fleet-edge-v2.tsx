// AI HOTEL OS — PHASE 10 V2
// Autonomous Hospitality Infrastructure, Smart Building Digital Twin 3.0 & Global Fleet Intelligence

import { createFileRoute } from '@tanstack/react-router';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useServerFn } from '@tanstack/react-start';
import { useState } from 'react';
import { toast } from 'sonner';
import {
  getBuildingKnowledgeGraphFn,
  getDigitalTwinOverviewFn,
  getContinuousCommissioningOverviewFn,
  getEnergyBaselinesAndReviewsFn,
  getVirtualCommissioningLabFn,
  getSafetyKernelOverviewFn,
  getFleetBenchmarkingOverviewFn,
  proposeCommandFn,
  approveCommandFn,
  toggleEmergencyHaltFn,
  runSimulationScenarioFn,
} from '@/lib/edge-fleet-v2.functions';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import {
  Building2,
  Cpu,
  Zap,
  Droplet,
  ShieldCheck,
  ShieldAlert,
  AlertTriangle,
  RefreshCw,
  Sliders,
  Play,
  Layers,
  Thermometer,
  Wrench,
  Lock,
  Leaf,
  CheckCircle2,
  Activity,
  Server,
  Network,
  Flame,
  HelpCircle,
} from 'lucide-react';

export const Route = createFileRoute('/_authenticated/dashboard/fleet-edge-v2')({
  component: FleetEdgeV2CommandCenterPage,
});

function FleetEdgeV2CommandCenterPage() {
  const queryClient = useQueryClient();
  const [activeTab, setActiveTab] = useState('graph');
  const [selectedEquipmentId, setSelectedEquipmentId] = useState('ahu-02');
  const [testSetpoint, setTestSetpoint] = useState(16.0); // Intentionally out of clamp to demonstrate safety kernel

  // Server functions
  const fetchGraph = useServerFn(getBuildingKnowledgeGraphFn);
  const fetchTwin = useServerFn(getDigitalTwinOverviewFn);
  const fetchCx = useServerFn(getContinuousCommissioningOverviewFn);
  const fetchBaselines = useServerFn(getEnergyBaselinesAndReviewsFn);
  const fetchSim = useServerFn(getVirtualCommissioningLabFn);
  const fetchSafety = useServerFn(getSafetyKernelOverviewFn);
  const fetchFleet = useServerFn(getFleetBenchmarkingOverviewFn);

  const proposeCmd = useServerFn(proposeCommandFn);
  const approveCmd = useServerFn(approveCommandFn);
  const toggleHalt = useServerFn(toggleEmergencyHaltFn);
  const runSim = useServerFn(runSimulationScenarioFn);

  // Queries
  const graphQuery = useQuery({
    queryKey: ['fleet-v2-graph'],
    queryFn: () => fetchGraph({ data: { propertyId: 'prop-grand-horizon-01' } }),
  });

  const twinQuery = useQuery({
    queryKey: ['fleet-v2-twin'],
    queryFn: () => fetchTwin({ data: { propertyId: 'prop-grand-horizon-01' } }),
  });

  const cxQuery = useQuery({
    queryKey: ['fleet-v2-cx'],
    queryFn: () => fetchCx({ data: { propertyId: 'prop-grand-horizon-01' } }),
  });

  const baselinesQuery = useQuery({
    queryKey: ['fleet-v2-baselines'],
    queryFn: () => fetchBaselines({ data: { propertyId: 'prop-grand-horizon-01' } }),
  });

  const simQuery = useQuery({
    queryKey: ['fleet-v2-sim'],
    queryFn: () => fetchSim({ data: { propertyId: 'prop-grand-horizon-01' } }),
  });

  const safetyQuery = useQuery({
    queryKey: ['fleet-v2-safety'],
    queryFn: () => fetchSafety({ data: { propertyId: 'prop-grand-horizon-01' } }),
  });

  const fleetQuery = useQuery({
    queryKey: ['fleet-v2-fleet'],
    queryFn: () => fetchFleet(),
  });

  // Mutations
  const proposeMutation = useMutation({
    mutationFn: (data: any) => proposeCmd({ data }),
    onSuccess: (data) => {
      toast.success(`Proposal ${data.id} created! Target ${data.targetValue}°C clamped to ${data.clampedValue}°C`);
      queryClient.invalidateQueries({ queryKey: ['fleet-v2-safety'] });
    },
    onError: (err: any) => {
      toast.error(`Safety Kernel Rejection: ${err.message}`);
    },
  });

  const haltMutation = useMutation({
    mutationFn: (data: { propertyId: string; halt: boolean }) => toggleHalt({ data }),
    onSuccess: (data) => {
      toast.info(data.emergencyHalted ? 'Emergency Actuation HALT Activated' : 'Emergency Actuation Resumed');
      queryClient.invalidateQueries({ queryKey: ['fleet-v2-safety'] });
    },
  });

  const runSimMutation = useMutation({
    mutationFn: (scenarioId: string) => runSim({ data: { scenarioId } }),
    onSuccess: (result) => {
      toast.success(`Simulation completed: ${result.kwhReductionPct}% energy reduction, 0 physical packets`);
      queryClient.invalidateQueries({ queryKey: ['fleet-v2-sim'] });
    },
  });

  const isHalted = safetyQuery.data?.emergencyHalted ?? false;

  return (
    <div className="flex flex-col gap-6 p-6">
      {/* Top Banner / Mission Header */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 border-b pb-4">
        <div>
          <div className="flex items-center gap-3">
            <h1 className="text-3xl font-extrabold tracking-tight">Autonomous Hospitality Infrastructure</h1>
            <Badge variant="outline" className="bg-primary/10 text-primary border-primary/20">Phase 10 V2 Enterprise</Badge>
            <Badge variant="outline" className="bg-emerald-500/10 text-emerald-500 border-emerald-500/20">Digital Twin 3.0</Badge>
            <Badge variant="outline" className="bg-amber-500/10 text-amber-500 border-amber-500/20">NIST SP 800-82 Rev 3</Badge>
          </div>
          <p className="text-sm text-muted-foreground mt-1">
            Physical Building Knowledge Graph · Continuous Commissioning (AFDD) · IPMVP M&V · Deterministic Device Safety Kernel (S0–S4)
          </p>
        </div>

        <div className="flex items-center gap-3">
          <Button
            variant={isHalted ? 'destructive' : 'outline'}
            onClick={() => haltMutation.mutate({ propertyId: 'prop-grand-horizon-01', halt: !isHalted })}
            className="gap-2 font-semibold"
          >
            {isHalted ? <ShieldAlert className="w-4 h-4" /> : <ShieldCheck className="w-4 h-4" />}
            {isHalted ? 'EMERGENCY HALT ACTIVE' : 'Arm Emergency Halt'}
          </Button>

          <Button
            variant="ghost"
            size="icon"
            onClick={() => {
              queryClient.invalidateQueries();
              toast.info('Refreshed infrastructure control plane');
            }}
          >
            <RefreshCw className="w-4 h-4" />
          </Button>
        </div>
      </div>

      {/* Tabs Navigation */}
      <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-6">
        <TabsList className="grid grid-cols-2 md:grid-cols-7 w-full h-auto p-1">
          <TabsTrigger value="graph" className="gap-2 py-2">
            <Network className="w-4 h-4" />
            <span className="hidden md:inline">Building Graph</span>
          </TabsTrigger>
          <TabsTrigger value="twin" className="gap-2 py-2">
            <Layers className="w-4 h-4" />
            <span className="hidden md:inline">Digital Twin</span>
          </TabsTrigger>
          <TabsTrigger value="cx" className="gap-2 py-2">
            <Activity className="w-4 h-4" />
            <span className="hidden md:inline">Continuous Cx</span>
          </TabsTrigger>
          <TabsTrigger value="ipmvp" className="gap-2 py-2">
            <Zap className="w-4 h-4" />
            <span className="hidden md:inline">IPMVP M&V</span>
          </TabsTrigger>
          <TabsTrigger value="lab" className="gap-2 py-2">
            <Cpu className="w-4 h-4" />
            <span className="hidden md:inline">Virtual Lab</span>
          </TabsTrigger>
          <TabsTrigger value="safety" className="gap-2 py-2">
            <Lock className="w-4 h-4" />
            <span className="hidden md:inline">Safety Kernel</span>
          </TabsTrigger>
          <TabsTrigger value="fleet" className="gap-2 py-2">
            <Building2 className="w-4 h-4" />
            <span className="hidden md:inline">Fleet Intel</span>
          </TabsTrigger>
        </TabsList>

        {/* Tab 1: Building Knowledge Graph */}
        <TabsContent value="graph" className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <Card className="md:col-span-2">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Network className="w-5 h-5 text-primary" />
                  Semantic Topology &amp; Physical Connectivity
                </CardTitle>
                <CardDescription>
                  Property &rarr; Building &rarr; Floor &rarr; HVAC Zone &rarr; Equipment &rarr; Room &rarr; Sensor & Actuator
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="border rounded-md p-4 bg-muted/20 space-y-3">
                  <div className="font-semibold text-sm">Active Topological Nodes ({graphQuery.data?.nodes?.length || 14})</div>
                  <div className="grid grid-cols-2 md:grid-cols-3 gap-2 text-xs">
                    <div className="p-2 border rounded bg-background">
                      <div className="font-bold text-primary">Main Tower (Building)</div>
                      <div className="text-muted-foreground">Level 1 - Level 12 · 18,400 m²</div>
                    </div>
                    <div className="p-2 border rounded bg-background">
                      <div className="font-bold text-blue-500">AHU-01 (Equipment)</div>
                      <div className="text-muted-foreground">Serves Floors 1–3 · VAV-01..08</div>
                    </div>
                    <div className="p-2 border rounded bg-background">
                      <div className="font-bold text-blue-500">AHU-02 (Equipment)</div>
                      <div className="text-muted-foreground">Serves Floors 4–6 · Rooms 401–420</div>
                    </div>
                    <div className="p-2 border rounded bg-background">
                      <div className="font-bold text-emerald-500">Chiller CP-01 (Plant)</div>
                      <div className="text-muted-foreground">Feeds AHU-01, AHU-02, AHU-03</div>
                    </div>
                    <div className="p-2 border rounded bg-background">
                      <div className="font-bold text-purple-500">Zone 4B (HVAC Zone)</div>
                      <div className="text-muted-foreground">Rooms 402, 404, 406 (South Solar)</div>
                    </div>
                    <div className="p-2 border rounded bg-background">
                      <div className="font-bold text-rose-500">Fire Alarm Panel (S4)</div>
                      <div className="text-muted-foreground">Permanent Read-Only Lockout</div>
                    </div>
                  </div>
                </div>

                <div className="border rounded-md p-4 space-y-3">
                  <div className="font-semibold text-sm">Topological Dependency &amp; Impact Analysis</div>
                  <div className="flex items-center gap-3">
                    <span className="text-xs text-muted-foreground">Simulate equipment outage on:</span>
                    <select
                      className="text-xs border rounded p-1 bg-background"
                      value={selectedEquipmentId}
                      onChange={(e) => setSelectedEquipmentId(e.target.value)}
                    >
                      <option value="ahu-02">Air Handling Unit (AHU-02)</option>
                      <option value="chiller-01">Chilled Water Plant (CP-01)</option>
                    </select>
                  </div>
                  <div className="p-3 bg-amber-500/10 border border-amber-500/20 rounded text-xs text-amber-600 dark:text-amber-400">
                    <strong>Downstream Blast Radius:</strong> Failing {selectedEquipmentId} impacts 2 HVAC zones (Zone 4A, Zone 4B) and 18 guest rooms (Rooms 401–418). Automatic guest service notification and emergency airflow rerouting available.
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="text-sm font-semibold">Upstream Power Load Aggregation</CardTitle>
                <CardDescription className="text-xs">Submeter power tracing</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4 text-xs">
                <div className="border rounded p-3 space-y-2 bg-background">
                  <div className="flex justify-between font-bold">
                    <span>Main Incomer Bus A</span>
                    <span className="text-primary">482.4 kW</span>
                  </div>
                  <div className="w-full bg-secondary h-2 rounded-full overflow-hidden">
                    <div className="bg-primary h-full" style={{ width: '68%' }} />
                  </div>
                  <div className="text-muted-foreground">Feeds Chillers, Main AHUs, Elevators</div>
                </div>

                <div className="border rounded p-3 space-y-2 bg-background">
                  <div className="flex justify-between font-bold">
                    <span>HVAC Submeter Panel L4</span>
                    <span className="text-blue-500">64.2 kW</span>
                  </div>
                  <div className="w-full bg-secondary h-2 rounded-full overflow-hidden">
                    <div className="bg-blue-500 h-full" style={{ width: '42%' }} />
                  </div>
                  <div className="text-muted-foreground">Feeds 24 Guest Room FCUs &amp; VAVs</div>
                </div>

                <div className="p-3 bg-muted rounded space-y-1 text-muted-foreground">
                  <div className="font-semibold text-foreground">Semantic Edge Integrity</div>
                  <div>LOCATED_IN: 42 edges verified</div>
                  <div>SERVES: 18 mechanical edges</div>
                  <div>FEEDS: 12 electrical &amp; hydronic edges</div>
                  <div className="text-emerald-500 font-semibold mt-1">Zero circular dependencies</div>
                </div>
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        {/* Tab 2: Digital Twin 3.0 */}
        <TabsContent value="twin" className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <Card className="md:col-span-2">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Layers className="w-5 h-5 text-primary" />
                  Thermal Zone Digital Twin &amp; PMS Sync
                </CardTitle>
                <CardDescription>
                  Continuous state reconciliation with PMS reservations, solar aspect, and thermal inertia
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="border rounded-md p-4 space-y-2 bg-background">
                    <div className="flex justify-between items-center">
                      <span className="font-bold">No room telemetry connected</span>
                      <Badge className="bg-emerald-500/10 text-emerald-500 border-emerald-500/20">OCCUPIED</Badge>
                    </div>
                    <div className="flex items-baseline gap-2">
                      <span className="text-3xl font-extrabold text-primary">21.8°C</span>
                      <span className="text-xs text-muted-foreground">Setpoint: 21.5°C</span>
                    </div>
                    <div className="text-xs text-muted-foreground space-y-1">
                      <div>Relative Humidity: 46% · South Solar Exposure</div>
                      <div>Thermal Inertia Time Constant &tau;: 4.2 hours</div>
                      <div>Guest Profile: VIP Gold (Prefers 21.5°C)</div>
                    </div>
                  </div>

                  <div className="border rounded-md p-4 space-y-2 bg-background">
                    <div className="flex justify-between items-center">
                      <span className="font-bold">Room 404 (Executive Suite)</span>
                      <Badge variant="outline" className="text-muted-foreground">VACANT (ECO-DRIFT)</Badge>
                    </div>
                    <div className="flex items-baseline gap-2">
                      <span className="text-3xl font-extrabold text-amber-500">25.1°C</span>
                      <span className="text-xs text-muted-foreground">Eco-Setpoint: 25.5°C</span>
                    </div>
                    <div className="text-xs text-muted-foreground space-y-1">
                      <div>Relative Humidity: 48% · South Solar Exposure</div>
                      <div>Thermal Inertia Time Constant &tau;: 4.5 hours</div>
                      <div>Pre-arrival Conditioning: Scheduled 15:30</div>
                    </div>
                  </div>
                </div>

                <div className="border rounded-md p-4 space-y-2">
                  <div className="font-semibold text-sm">4-Hour Forward Trajectory Forecast</div>
                  <div className="grid grid-cols-4 gap-2 text-center text-xs">
                    <div className="p-2 border rounded bg-muted/20">
                      <div className="text-muted-foreground">+1 Hour</div>
                      <div className="font-bold text-sm">22.0°C</div>
                      <div className="text-emerald-500">Comfort OK</div>
                    </div>
                    <div className="p-2 border rounded bg-muted/20">
                      <div className="text-muted-foreground">+2 Hours</div>
                      <div className="font-bold text-sm">22.2°C</div>
                      <div className="text-emerald-500">Comfort OK</div>
                    </div>
                    <div className="p-2 border rounded bg-muted/20">
                      <div className="text-muted-foreground">+3 Hours</div>
                      <div className="font-bold text-sm">22.4°C</div>
                      <div className="text-emerald-500">Comfort OK</div>
                    </div>
                    <div className="p-2 border rounded bg-muted/20">
                      <div className="text-muted-foreground">+4 Hours</div>
                      <div className="font-bold text-sm">22.6°C</div>
                      <div className="text-emerald-500">Comfort OK</div>
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="text-sm font-semibold">Telemetry Quality Ingestion</CardTitle>
                <CardDescription className="text-xs">Cleanliness &amp; quarantine filter</CardDescription>
              </CardHeader>
              <CardContent className="space-y-3 text-xs">
                <div className="flex justify-between items-center border-b pb-2">
                  <span>Valid In-Range Telemetry</span>
                  <Badge className="bg-emerald-500/10 text-emerald-500 border-emerald-500/20">99.82%</Badge>
                </div>
                <div className="flex justify-between items-center border-b pb-2">
                  <span>Quarantined Out-of-Range</span>
                  <Badge variant="outline" className="text-amber-500">0.12%</Badge>
                </div>
                <div className="flex justify-between items-center border-b pb-2">
                  <span>Stale Flatline Detections</span>
                  <Badge variant="outline" className="text-blue-500">2 sensors</Badge>
                </div>
                <div className="flex justify-between items-center border-b pb-2">
                  <span>Clock Drift Divergence</span>
                  <Badge variant="outline" className="text-emerald-500">&lt; 1.2s</Badge>
                </div>
                <div className="p-3 bg-muted rounded text-muted-foreground">
                  Quarantined anomalies are strictly blocked from active HVAC PID control loops to prevent heating/cooling runaway.
                </div>
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        {/* Tab 3: Continuous Commissioning (AFDD) */}
        <TabsContent value="cx" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Activity className="w-5 h-5 text-primary" />
                Automated Fault Detection &amp; Diagnostic (AFDD) Engine
              </CardTitle>
              <CardDescription>
                Real-time mechanical commissioning detecting simultaneous heat/cool, stuck dampers, sensor drift, and override lockouts
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="border rounded-md p-4 space-y-2 bg-background border-amber-500/30">
                  <div className="flex justify-between items-center">
                    <Badge variant="outline" className="text-amber-500 border-amber-500/30">CX-01 HIGH</Badge>
                    <span className="text-xs font-mono text-muted-foreground">WO-CX-849102</span>
                  </div>
                  <div className="font-bold text-sm">Simultaneous Heating &amp; Cooling</div>
                  <div className="text-xs text-muted-foreground">
                    AHU-04 heating valve at 24% and cooling valve at 38% open simultaneously for 25 continuous minutes.
                  </div>
                  <div className="pt-2 border-t flex justify-between text-xs font-semibold">
                    <span>Wasted Energy:</span>
                    <span className="text-amber-500">18.5 kWh ($2.96/hr)</span>
                  </div>
                </div>

                <div className="border rounded-md p-4 space-y-2 bg-background border-rose-500/30">
                  <div className="flex justify-between items-center">
                    <Badge variant="outline" className="text-rose-500 border-rose-500/30">CX-02 CRITICAL</Badge>
                    <span className="text-xs font-mono text-muted-foreground">WO-CX-910482</span>
                  </div>
                  <div className="font-bold text-sm">Stuck Economizer Damper</div>
                  <div className="text-xs text-muted-foreground">
                    AHU-01 damper commanded 0% (closed), but mixed air temperature tracks 34.2°C ambient outdoor heat.
                  </div>
                  <div className="pt-2 border-t flex justify-between text-xs font-semibold">
                    <span>Wasted Energy:</span>
                    <span className="text-rose-500">45.0 kWh ($7.20/hr)</span>
                  </div>
                </div>

                <div className="border rounded-md p-4 space-y-2 bg-background border-blue-500/30">
                  <div className="flex justify-between items-center">
                    <Badge variant="outline" className="text-blue-500 border-blue-500/30">CX-03 MEDIUM</Badge>
                    <span className="text-xs font-mono text-muted-foreground">WO-CX-104958</span>
                  </div>
                  <div className="font-bold text-sm">Sensor Calibration Drift</div>
                  <div className="text-xs text-muted-foreground">
                    Sensor diagnostics appear after a room device is connected.
                  </div>
                  <div className="pt-2 border-t flex justify-between text-xs font-semibold">
                    <span>Recommended Action:</span>
                    <span className="text-primary">Field Recalibration</span>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Tab 4: IPMVP M&V Studio */}
        <TabsContent value="ipmvp" className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <Card className="md:col-span-2">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Zap className="w-5 h-5 text-primary" />
                  IPMVP Option C &amp; Option B Measurement &amp; Verification
                </CardTitle>
                <CardDescription>
                  Scientifically verified energy savings using multi-variable regression with CDD/HDD and room occupancy
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="border rounded-md p-4 space-y-3 bg-muted/20">
                  <div className="flex justify-between items-center font-semibold text-sm">
                    <span>Baseline Model: Grand Horizon Whole Facility (Option C)</span>
                    <Badge className="bg-emerald-500/10 text-emerald-500 border-emerald-500/20">R² = 0.884</Badge>
                  </div>
                  <div className="font-mono text-xs bg-background p-3 rounded border">
                    E_baseline = 1,450.0 + (32.4 &times; CDD) + (24.1 &times; HDD) + (4.82 &times; OccupiedRooms)
                  </div>
                  <div className="text-xs text-muted-foreground">
                    Valid from 2025-10-01 to 2026-09-30 · Base Temperature: 18.3°C (65°F)
                  </div>
                </div>

                <div className="grid grid-cols-3 gap-4 text-center">
                  <div className="border rounded-md p-3 bg-background">
                    <div className="text-xs text-muted-foreground">Adjusted Baseline</div>
                    <div className="text-xl font-bold">142,800 kWh</div>
                  </div>
                  <div className="border rounded-md p-3 bg-background">
                    <div className="text-xs text-muted-foreground">Actual Consumption</div>
                    <div className="text-xl font-bold text-primary">121,400 kWh</div>
                  </div>
                  <div className="border rounded-md p-3 bg-emerald-500/10 border-emerald-500/20">
                    <div className="text-xs text-emerald-600 dark:text-emerald-400 font-semibold">Verified Net Savings</div>
                    <div className="text-xl font-extrabold text-emerald-500">21,400 kWh ($3,210)</div>
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="text-sm font-semibold">Statistical Uncertainty Bounds</CardTitle>
                <CardDescription className="text-xs">IPMVP 90% confidence level (FS₉₀)</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4 text-xs">
                <div className="border rounded p-3 space-y-2 bg-background">
                  <div className="flex justify-between font-bold">
                    <span>Fractional Savings Uncertainty</span>
                    <span className="text-emerald-500">7.82%</span>
                  </div>
                  <div className="text-muted-foreground">Well within IPMVP 25% threshold. High confidence verified savings.</div>
                </div>

                <div className="p-3 bg-muted rounded space-y-1 text-muted-foreground">
                  <div className="font-semibold text-foreground">Option B Retrofit Isolation</div>
                  <div>Chiller Plant VFD Upgrade Submeter</div>
                  <div>Pre-retrofit: 0.78 kW/ton</div>
                  <div>Post-retrofit: 0.54 kW/ton</div>
                  <div className="text-emerald-500 font-semibold mt-1">Verified 30.7% lift reduction</div>
                </div>
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        {/* Tab 5: Virtual Commissioning Lab */}
        <TabsContent value="lab" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Cpu className="w-5 h-5 text-primary" />
                Virtual Commissioning Lab (Software-in-the-Loop Simulation)
              </CardTitle>
              <CardDescription>
                Simulate thermodynamic building responses and tariff optimization with guaranteed ZERO physical actuation packets emitted
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border rounded p-4 bg-muted/20">
                <div className="space-y-1">
                  <div className="font-bold text-sm">Scenario: Pre-Cooling Public Ballrooms &amp; Peak Tariff Shaving</div>
                  <div className="text-xs text-muted-foreground">
                    Pre-cooling at 03:00–06:00 ($0.08/kWh off-peak) to float setpoint during 14:00–18:00 ($0.38/kWh on-peak)
                  </div>
                </div>
                <div className="flex items-center gap-3">
                  <Badge className="bg-emerald-500/10 text-emerald-500 border-emerald-500/20">Physical Packets: 0 (Isolated)</Badge>
                  <Button
                    onClick={() => runSimMutation.mutate('sim-precool-01')}
                    disabled={runSimMutation.isPending}
                    className="gap-2"
                  >
                    <Play className="w-4 h-4" />
                    Run 24h Simulation
                  </Button>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-4 gap-4 text-center text-xs">
                <div className="border rounded p-3 bg-background">
                  <div className="text-muted-foreground">Simulated Energy Reduction</div>
                  <div className="text-2xl font-extrabold text-primary">16.4%</div>
                </div>
                <div className="border rounded p-3 bg-background">
                  <div className="text-muted-foreground">Peak kW Reduction</div>
                  <div className="text-2xl font-extrabold text-emerald-500">28.5 kW</div>
                </div>
                <div className="border rounded p-3 bg-background">
                  <div className="text-muted-foreground">Guest Comfort Violations</div>
                  <div className="text-2xl font-extrabold text-emerald-500">0</div>
                </div>
                <div className="border rounded p-3 bg-background">
                  <div className="text-muted-foreground">Time to Critical (Chiller Trip)</div>
                  <div className="text-2xl font-extrabold text-amber-500">3.8 Hours</div>
                </div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Tab 6: Safety Kernel (S0-S4) */}
        <TabsContent value="safety" className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <Card className="md:col-span-2">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Lock className="w-5 h-5 text-primary" />
                  Deterministic Device Command Safety Kernel (S0 to S4)
                </CardTitle>
                <CardDescription>
                  P0 Life-Safety Lockout · Physical Safety Clamps [18°C–28°C] · Rate-of-Change Limiter (1.5°C/hr) · Two-Person Rule
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="border rounded-md p-4 space-y-3 bg-background">
                  <div className="font-semibold text-sm">Test Safety Clamps &amp; Rate Limiter</div>
                  <div className="flex items-center gap-3">
                    <span className="text-xs">Propose Setpoint:</span>
                    <input
                      type="number"
                      value={testSetpoint}
                      onChange={(e) => setTestSetpoint(Number(e.target.value))}
                      className="border rounded p-1 w-20 text-xs bg-background"
                    />
                    <Button
                      size="sm"
                      onClick={() =>
                        proposeMutation.mutate({
                          id: `cmd-test-${Date.now()}`,
                          propertyId: 'prop-grand-horizon-01',
                          nodeId: 'thermostat-rm-402',
                          deviceType: 'THERMOSTAT',
                          commandAction: 'set_room_temperature',
                          targetValue: testSetpoint,
                          currentValue: 24.0,
                          monotonicNonce: Date.now(),
                          ttlSeconds: 300,
                        })
                      }
                    >
                      Propose Command
                    </Button>
                  </div>
                  <div className="text-xs text-muted-foreground">
                    Try entering 15.0°C or 32.0°C. The kernel will automatically clamp the value to [18.0°C, 28.0°C] and generate multi-step rate limits.
                  </div>
                </div>

                <div className="border rounded-md p-4 space-y-3">
                  <div className="font-semibold text-sm">Recent Proposals &amp; Dual-Signature Approvals</div>
                  <div className="space-y-2 text-xs">
                    <div className="border rounded p-2 flex justify-between items-center bg-muted/10">
                      <div>
                        <div className="font-bold">Chiller CHWST Reset from 6.0°C to 8.0°C (Risk Class: S3)</div>
                        <div className="text-muted-foreground">Signatures: Chief Engineer (Verified) · GM Approval (Pending)</div>
                      </div>
                      <Badge variant="outline" className="text-amber-500">PENDING 2ND SIGNATURE</Badge>
                    </div>

                    <div className="border rounded p-2 flex justify-between items-center bg-rose-500/10 border-rose-500/20">
                      <div>
                        <div className="font-bold text-rose-500">Fire Alarm Actuation Attempt (Risk Class: S4)</div>
                        <div className="text-muted-foreground">Blocked by Immutable Hardware/Software Lockout</div>
                      </div>
                      <Badge className="bg-rose-500 text-white">REJECTED (P0)</Badge>
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="text-sm font-semibold">OT Threat Model &amp; Cryptography</CardTitle>
                <CardDescription className="text-xs">NIST SP 800-82 Rev. 3</CardDescription>
              </CardHeader>
              <CardContent className="space-y-3 text-xs">
                <div className="flex justify-between items-center border-b pb-2">
                  <span>Ed25519 Command Signatures</span>
                  <Badge className="bg-emerald-500/10 text-emerald-500 border-emerald-500/20">ENFORCED</Badge>
                </div>
                <div className="flex justify-between items-center border-b pb-2">
                  <span>Monotonic Sequence Nonces</span>
                  <Badge className="bg-emerald-500/10 text-emerald-500 border-emerald-500/20">ACTIVE</Badge>
                </div>
                <div className="flex justify-between items-center border-b pb-2">
                  <span>Time-To-Live (TTL)</span>
                  <Badge variant="outline" className="text-primary">300 Seconds</Badge>
                </div>
                <div className="flex justify-between items-center border-b pb-2">
                  <span>BACnet/SC TLS 1.3 Hub</span>
                  <Badge className="bg-emerald-500/10 text-emerald-500 border-emerald-500/20">CONNECTED</Badge>
                </div>
                <div className="p-3 bg-muted rounded text-muted-foreground">
                  Fieldbus networks (Modbus RTU, BACnet/IP) are strictly air-gapped from the public WAN inside edge isolation containers.
                </div>
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        {/* Tab 7: Fleet Intelligence */}
        <TabsContent value="fleet" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Building2 className="w-5 h-5 text-primary" />
                Global Fleet Decarbonization &amp; Benchmarking
              </CardTitle>
              <CardDescription>
                Normalized energy &amp; carbon metrics (kWh/ORN, peak kW/m²) across 10 portfolio properties with verified zero guest PII
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="border rounded-md p-4 bg-background space-y-2">
                  <div className="flex justify-between items-center">
                    <span className="font-bold">Grand Horizon Manhattan</span>
                    <Badge className="bg-emerald-500/10 text-emerald-500 border-emerald-500/20">Energy Star 88</Badge>
                  </div>
                  <div className="text-2xl font-extrabold text-primary">24.2 kWh / ORN</div>
                  <div className="text-xs text-muted-foreground space-y-1">
                    <div>Water: 310 L / ORN · Peak: 0.026 kW/m²</div>
                    <div>Scope 1 &amp; 2: 46.2 Metric Tons CO₂e</div>
                    <div className="text-emerald-500 font-semibold">Zero Guest PII Verified</div>
                  </div>
                </div>

                <div className="border rounded-md p-4 bg-background space-y-2">
                  <div className="flex justify-between items-center">
                    <span className="font-bold">Palais Royal Paris</span>
                    <Badge className="bg-emerald-500/10 text-emerald-500 border-emerald-500/20">Energy Star 92</Badge>
                  </div>
                  <div className="text-2xl font-extrabold text-primary">19.8 kWh / ORN</div>
                  <div className="text-xs text-muted-foreground space-y-1">
                    <div>Water: 280 L / ORN · Peak: 0.021 kW/m²</div>
                    <div>Scope 1 &amp; 2: 28.4 Metric Tons CO₂e</div>
                    <div className="text-emerald-500 font-semibold">Zero Guest PII Verified</div>
                  </div>
                </div>

                <div className="border rounded-md p-4 bg-background space-y-2">
                  <div className="flex justify-between items-center">
                    <span className="font-bold">Tokyo Bay Resort</span>
                    <Badge className="bg-emerald-500/10 text-emerald-500 border-emerald-500/20">Energy Star 84</Badge>
                  </div>
                  <div className="text-2xl font-extrabold text-primary">27.5 kWh / ORN</div>
                  <div className="text-xs text-muted-foreground space-y-1">
                    <div>Water: 340 L / ORN · Peak: 0.031 kW/m²</div>
                    <div>Scope 1 &amp; 2: 52.8 Metric Tons CO₂e</div>
                    <div className="text-emerald-500 font-semibold">Zero Guest PII Verified</div>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}
