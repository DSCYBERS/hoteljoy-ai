// AI HOTEL OS — PHASE 10
// Global Hotel AI Operating Network, Smart Property Infrastructure & Fleet Command Center

import { createFileRoute } from '@tanstack/react-router';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useServerFn } from '@tanstack/react-start';
import { useState } from 'react';
import { toast } from 'sonner';
import {
  getFleetOverviewFn,
  getEdgeGatewayDetailsFn,
  dispatchSignedDeviceCommandFn,
  setGuestManualOverrideFn,
  applyAutomatedComfortPolicyFn,
  triggerHardwareEmergencyStopFn,
  releaseHardwareEmergencyStopFn,
  generateSustainabilityReportFn,
  evaluateChillerPerformanceFn,
  reconcileGatewayOfflineBufferFn
} from '@/lib/edge-fleet.functions';
import {
  GatewayRecord,
  EdgeDeviceRecord,
  TelemetryPacket,
  FleetPropertySummary,
  FleetRecommendation,
  EquipmentAnomalyTicket,
  SustainabilityReport,
  HardwareEmergencyStop
} from '@/lib/edge-fleet';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import {
  Building2,
  Cpu,
  Zap,
  Droplet,
  Flame,
  ShieldCheck,
  ShieldAlert,
  AlertTriangle,
  RefreshCw,
  Sliders,
  Play,
  RotateCcw,
  Layers,
  Thermometer,
  Wrench,
  Radio,
  Lock,
  Leaf,
  CheckCircle2,
  Activity,
  Server
} from 'lucide-react';

export const Route = createFileRoute('/_authenticated/dashboard/fleet-edge')({
  component: FleetEdgeCommandCenterPage,
});

interface FleetOverviewData {
  overview: {
    properties: FleetPropertySummary[];
    totalRooms: number;
    averageKwhPerOrn: number;
    averageWaterPerOrn: number;
    averageCarbonPerOrn: number;
    fleetHealthScorePct: number;
  };
  recommendations: FleetRecommendation[];
  tickets: EquipmentAnomalyTicket[];
}

interface EdgeGatewayDetailsData {
  gateway?: GatewayRecord;
  devices: EdgeDeviceRecord[];
  recentTelemetry: TelemetryPacket[];
  activeStops: HardwareEmergencyStop[];
  bufferedCount: number;
}

function FleetEdgeCommandCenterPage() {
  const queryClient = useQueryClient();
  const [activeTab, setActiveTab] = useState('fleet');
  const [selectedRoom, setSelectedRoom] = useState('101');
  const [targetCelsius, setTargetCelsius] = useState(21.5);
  const [manualCelsius, setManualCelsius] = useState(23.0);
  const [stopScope, setStopScope] = useState<'GLOBAL' | 'PROPERTY' | 'EQUIPMENT_CATEGORY'>('PROPERTY');
  const [stopReason, setStopReason] = useState('Central chiller scheduled vibration overhaul');
  const [coolingTons, setCoolingTons] = useState(300);
  const [powerKw, setPowerKw] = useState(280);

  const fetchFleetFn = useServerFn(getFleetOverviewFn);
  const fetchGatewayFn = useServerFn(getEdgeGatewayDetailsFn);
  const dispatchCommandFn = useServerFn(dispatchSignedDeviceCommandFn);
  const manualOverrideFn = useServerFn(setGuestManualOverrideFn);
  const comfortPolicyFn = useServerFn(applyAutomatedComfortPolicyFn);
  const triggerStopFn = useServerFn(triggerHardwareEmergencyStopFn);
  const releaseStopFn = useServerFn(releaseHardwareEmergencyStopFn);
  const reportFn = useServerFn(generateSustainabilityReportFn);
  const evaluateChillerFn = useServerFn(evaluateChillerPerformanceFn);
  const reconcileBufferFn = useServerFn(reconcileGatewayOfflineBufferFn);

  const { data: fleetData, isLoading: isFleetLoading, refetch: refetchFleet } = useQuery<FleetOverviewData>({
    queryKey: ['fleet-overview'],
    queryFn: async () => {
      const res = await fetchFleetFn();
      return res as FleetOverviewData;
    }
  });

  const { data: edgeData, isLoading: isEdgeLoading, refetch: refetchEdge } = useQuery<EdgeGatewayDetailsData>({
    queryKey: ['edge-gateway-details'],
    queryFn: async () => {
      const res = await fetchGatewayFn();
      return res as EdgeGatewayDetailsData;
    }
  });

  const { data: sustainabilityReport, refetch: runSustainabilityReport, isFetching: isReporting } = useQuery<SustainabilityReport>({
    queryKey: ['sustainability-report'],
    queryFn: async () => {
      const res = await reportFn({ data: { propertyId: 'prop_grand_horizon', tenantId: 'tenant_grand_horizon', periodDays: 30 } });
      return res as SustainabilityReport;
    },
    enabled: activeTab === 'sustainability'
  });

  // Mutations
  const comfortPolicyMutation = useMutation({
    mutationFn: async () => {
      return comfortPolicyFn({
        data: {
          roomNumber: selectedRoom,
          occupancyStatus: 'VACANT',
          desiredSetpoint: targetCelsius
        }
      });
    },
    onSuccess: (res: any) => {
      if (res.applied) {
        toast.success(`Automated Setpoint Applied: ${res.effectiveSetpoint}°C. ${res.reason}`);
      } else {
        toast.warning(res.reason);
      }
    }
  });

  const manualOverrideMutation = useMutation({
    mutationFn: async () => {
      return manualOverrideFn({
        data: {
          roomNumber: selectedRoom,
          requestedCelsius: manualCelsius,
          durationHours: 4
        }
      });
    },
    onSuccess: (res: any) => {
      if (res.success) {
        toast.success(`Guest Manual Override Active: ${res.effectiveSetpoint}°C (Precedence locked for 4h).`);
      }
    }
  });

  const triggerStopMutation = useMutation({
    mutationFn: async () => {
      return triggerStopFn({
        data: {
          scope: stopScope,
          targetId: stopScope === 'GLOBAL' ? 'ALL' : 'prop_grand_horizon',
          reason: stopReason,
          activatedBy: 'chief_engineer_robert'
        }
      });
    },
    onSuccess: () => {
      toast.warning('Hardware Emergency Stop Activated! Commands suspended.');
      queryClient.invalidateQueries({ queryKey: ['edge-gateway-details'] });
    }
  });

  const releaseStopMutation = useMutation({
    mutationFn: async (stopId: string) => {
      return releaseStopFn({ data: { stopId } });
    },
    onSuccess: () => {
      toast.success('Hardware Emergency Stop Deactivated. Normal actuation restored.');
      queryClient.invalidateQueries({ queryKey: ['edge-gateway-details'] });
    }
  });

  const evaluateChillerMutation = useMutation({
    mutationFn: async () => {
      return evaluateChillerFn({
        data: {
          propertyId: 'prop_grand_horizon',
          deviceId: 'dev_chiller_primary',
          coolingTonnage: coolingTons,
          electricalPowerKw: powerKw
        }
      });
    },
    onSuccess: (res: any) => {
      if (res.isDegraded) {
        toast.error(`Chiller COP Degraded: ${res.cop} (Threshold: 4.2). Work order created!`);
        queryClient.invalidateQueries({ queryKey: ['fleet-overview'] });
      } else {
        toast.success(`Chiller COP Healthy: ${res.cop}`);
      }
    }
  });

  const reconcileMutation = useMutation({
    mutationFn: async () => {
      return reconcileBufferFn({ data: { gatewayId: 'gw_grand_horizon_01' } });
    },
    onSuccess: (res: any) => {
      toast.success(`Store-and-forward buffer replayed: ${res.replayedCount} packets synchronized.`);
      queryClient.invalidateQueries({ queryKey: ['edge-gateway-details'] });
    }
  });

  if (isFleetLoading || isEdgeLoading || !fleetData || !edgeData) {
    return (
      <div className="flex h-96 items-center justify-center">
        <RefreshCw className="h-8 w-8 animate-spin text-primary" />
        <span className="ml-3 text-lg font-medium text-muted-foreground">Connecting to Hotel Edge Gateway...</span>
      </div>
    );
  }

  const isEmergencyStopActive = edgeData.activeStops && edgeData.activeStops.length > 0;

  return (
    <div className="space-y-6 p-6">
      {/* Top Banner */}
      <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between border-b pb-4">
        <div>
          <div className="flex items-center gap-3">
            <h1 className="text-2xl font-bold tracking-tight">Hotel AI Operating Network & Smart Infrastructure</h1>
            <Badge variant="outline" className="border-indigo-500/40 bg-indigo-500/10 text-indigo-400">
              Phase 10 Fleet & Edge
            </Badge>
            {isEmergencyStopActive ? (
              <Badge variant="destructive" className="flex items-center gap-1">
                <ShieldAlert className="h-3 w-3" /> HARDWARE STOP ACTIVE
              </Badge>
            ) : (
              <Badge variant="outline" className="border-emerald-500/40 bg-emerald-500/10 text-emerald-400 flex items-center gap-1">
                <ShieldCheck className="h-3 w-3" /> NISTIR 8259A Compliant Edge
              </Badge>
            )}
            <Badge variant="secondary" className="font-mono text-xs">
              <Server className="h-3 w-3 mr-1 inline" /> {edgeData.gateway?.status}
            </Badge>
          </div>
          <p className="text-sm text-muted-foreground mt-1">
            Global Fleet Intelligence · Edge Gateway OS · BACnet & MQTT Telemetry · Resource Analytics · Safety Guardrails
          </p>
        </div>

        <div className="flex items-center gap-2">
          <Button variant="outline" size="sm" onClick={() => { refetchFleet(); refetchEdge(); }} className="gap-1.5">
            <RefreshCw className="h-4 w-4" /> Refresh Edge
          </Button>

          {isEmergencyStopActive ? (
            <Button
              variant="outline"
              size="sm"
              className="border-emerald-500 text-emerald-500 hover:bg-emerald-500/10"
              onClick={() => edgeData.activeStops[0] && releaseStopMutation.mutate(edgeData.activeStops[0].stopId)}
            >
              Resume Hardware Control
            </Button>
          ) : (
            <Button
              variant="destructive"
              size="sm"
              className="gap-1.5"
              onClick={() => triggerStopMutation.mutate()}
            >
              <ShieldAlert className="h-4 w-4" /> Hardware E-Stop
            </Button>
          )}
        </div>
      </div>

      {/* Fleet KPI Metric Banner */}
      <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-6 gap-3">
        <Card className="bg-card/50">
          <CardHeader className="p-3 pb-1">
            <CardDescription className="text-xs">Fleet Health</CardDescription>
            <CardTitle className="text-lg flex items-center gap-1.5 text-emerald-400">
              <Activity className="h-4 w-4" /> {fleetData.overview.fleetHealthScorePct}%
            </CardTitle>
          </CardHeader>
          <CardContent className="p-3 pt-0 text-xs text-muted-foreground">
            {fleetData.overview.totalRooms} Rooms Managed
          </CardContent>
        </Card>

        <Card className="bg-card/50">
          <CardHeader className="p-3 pb-1">
            <CardDescription className="text-xs">Energy Intensity</CardDescription>
            <CardTitle className="text-lg text-amber-400 flex items-center gap-1">
              <Zap className="h-4 w-4" /> {fleetData.overview.averageKwhPerOrn}
            </CardTitle>
          </CardHeader>
          <CardContent className="p-3 pt-0 text-xs text-muted-foreground">
            kWh / Occupied Room Night
          </CardContent>
        </Card>

        <Card className="bg-card/50">
          <CardHeader className="p-3 pb-1">
            <CardDescription className="text-xs">Water Intensity</CardDescription>
            <CardTitle className="text-lg text-cyan-400 flex items-center gap-1">
              <Droplet className="h-4 w-4" /> {fleetData.overview.averageWaterPerOrn} L
            </CardTitle>
          </CardHeader>
          <CardContent className="p-3 pt-0 text-xs text-muted-foreground">
            Liters / Occupied Room Night
          </CardContent>
        </Card>

        <Card className="bg-card/50">
          <CardHeader className="p-3 pb-1">
            <CardDescription className="text-xs">Carbon Intensity</CardDescription>
            <CardTitle className="text-lg text-emerald-400 flex items-center gap-1">
              <Leaf className="h-4 w-4" /> {fleetData.overview.averageCarbonPerOrn} kg
            </CardTitle>
          </CardHeader>
          <CardContent className="p-3 pt-0 text-xs text-muted-foreground">
            CO2e / Occupied Room Night
          </CardContent>
        </Card>

        <Card className="bg-card/50">
          <CardHeader className="p-3 pb-1">
            <CardDescription className="text-xs">Edge Devices</CardDescription>
            <CardTitle className="text-lg text-primary flex items-center gap-1">
              <Cpu className="h-4 w-4" /> {edgeData.devices.length}
            </CardTitle>
          </CardHeader>
          <CardContent className="p-3 pt-0 text-xs text-muted-foreground">
            BACnet · Modbus · MQTT
          </CardContent>
        </Card>

        <Card className="bg-card/50">
          <CardHeader className="p-3 pb-1">
            <CardDescription className="text-xs">Life-Safety Status</CardDescription>
            <CardTitle className="text-lg text-rose-400 flex items-center gap-1">
              <Lock className="h-4 w-4" /> READ-ONLY
            </CardTitle>
          </CardHeader>
          <CardContent className="p-3 pt-0 text-xs text-muted-foreground">
            Fire & Egress Locked
          </CardContent>
        </Card>
      </div>

      {/* Main Tabs */}
      <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-4">
        <TabsList className="grid grid-cols-2 md:grid-cols-6 h-auto p-1 bg-muted/40">
          <TabsTrigger value="fleet" className="text-xs py-2 gap-1.5">
            <Building2 className="h-3.5 w-3.5" /> Fleet Command
          </TabsTrigger>
          <TabsTrigger value="edge" className="text-xs py-2 gap-1.5">
            <Server className="h-3.5 w-3.5" /> Edge Gateway
          </TabsTrigger>
          <TabsTrigger value="comfort" className="text-xs py-2 gap-1.5">
            <Thermometer className="h-3.5 w-3.5" /> Smart Room Controls
          </TabsTrigger>
          <TabsTrigger value="sustainability" className="text-xs py-2 gap-1.5">
            <Leaf className="h-3.5 w-3.5" /> Sustainability Analytics
          </TabsTrigger>
          <TabsTrigger value="equipment" className="text-xs py-2 gap-1.5">
            <Wrench className="h-3.5 w-3.5" /> Equipment Intelligence
          </TabsTrigger>
          <TabsTrigger value="security" className="text-xs py-2 gap-1.5">
            <ShieldCheck className="h-3.5 w-3.5" /> Safety & Security
          </TabsTrigger>
        </TabsList>

        {/* TAB 1: Fleet Command Center */}
        <TabsContent value="fleet" className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <Card className="md:col-span-2">
              <CardHeader className="pb-3">
                <div className="flex items-center justify-between">
                  <div>
                    <CardTitle className="text-base flex items-center gap-2">
                      <Building2 className="h-4 w-4 text-primary" /> Multi-Property Fleet Benchmarking
                    </CardTitle>
                    <CardDescription className="text-xs">
                      Normalized operational and energy intensity comparison across authorized hotel group properties
                    </CardDescription>
                  </div>
                  <Badge variant="outline" className="text-xs border-indigo-500/30 text-indigo-400">
                    Grand Horizon Fleet
                  </Badge>
                </div>
              </CardHeader>
              <CardContent>
                <div className="border rounded-md divide-y text-xs">
                  {fleetData.overview.properties.map((prop) => (
                    <div key={prop.propertyId} className="p-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="font-bold text-foreground">{prop.propertyName}</span>
                          <Badge variant="outline" className="font-mono text-[10px]">{prop.roomCount} Rooms</Badge>
                          <Badge variant="secondary" className="text-[10px]">{prop.activeGatewayStatus}</Badge>
                        </div>
                        <div className="text-[11px] text-muted-foreground mt-0.5">
                          Occupancy: {prop.occupancyPct}% · Setback Policy: {prop.nightSetbackPolicyCelsius}°C
                        </div>
                      </div>

                      <div className="flex items-center gap-4 text-xs font-mono">
                        <div className="text-right">
                          <span className="text-muted-foreground text-[10px]">Energy:</span>
                          <div className="font-semibold text-amber-400">{prop.kwhPerOrn} kWh/ORN</div>
                        </div>
                        <div className="text-right">
                          <span className="text-muted-foreground text-[10px]">Water:</span>
                          <div className="font-semibold text-cyan-400">{prop.waterLitersPerOrn} L/ORN</div>
                        </div>
                        <div className="text-right">
                          <span className="text-muted-foreground text-[10px]">Health:</span>
                          <div className="font-semibold text-emerald-400">{prop.equipmentHealthScorePct}%</div>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="pb-3">
                <CardTitle className="text-base flex items-center gap-2">
                  <Zap className="h-4 w-4 text-amber-400" /> Fleet AI Recommendations
                </CardTitle>
                <CardDescription className="text-xs">
                  Peer-optimized cross-hotel policy alignment
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-3">
                {fleetData.recommendations.map((rec) => (
                  <div key={rec.recommendationId} className="p-3 rounded border border-amber-500/30 bg-card/60 space-y-2 text-xs">
                    <div className="flex items-center justify-between font-bold text-foreground">
                      <span>{rec.title}</span>
                      <Badge variant="outline" className="text-[10px] border-emerald-500 text-emerald-400">
                        +${rec.projectedAnnualSavingsUsd.toLocaleString()}/yr
                      </Badge>
                    </div>
                    <p className="text-muted-foreground">{rec.description}</p>
                    <div className="flex items-center justify-between text-[10px] text-muted-foreground border-t pt-1.5">
                      <span>Carbon: -{rec.projectedCarbonSavingsKg.toLocaleString()} kg CO2e</span>
                      <span className="text-emerald-400 font-mono">{rec.privacyGuarantee}</span>
                    </div>
                  </div>
                ))}
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        {/* TAB 2: Hotel Edge Gateway & Live Telemetry */}
        <TabsContent value="edge" className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <Card>
              <CardHeader className="pb-3">
                <CardTitle className="text-base flex items-center gap-2">
                  <Server className="h-4 w-4 text-primary" /> Edge Gateway Status
                </CardTitle>
                <CardDescription className="text-xs">
                  On-premise hardware node health & store-and-forward buffer
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-3 text-xs">
                <div className="p-3 rounded bg-muted/20 border space-y-2">
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Node ID:</span>
                    <span className="font-mono font-semibold">{edgeData.gateway?.gatewayId}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Hardware Model:</span>
                    <span>{edgeData.gateway?.hardwareModel}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">MAC Address:</span>
                    <span className="font-mono">{edgeData.gateway?.macAddress}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Firmware:</span>
                    <Badge variant="outline" className="text-[10px]">{edgeData.gateway?.firmwareVersion}</Badge>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Offline Buffer:</span>
                    <span className="font-mono">{edgeData.bufferedCount} Packets Queued</span>
                  </div>
                </div>

                {edgeData.bufferedCount > 0 && (
                  <Button
                    size="sm"
                    className="w-full text-xs gap-1.5"
                    onClick={() => reconcileMutation.mutate()}
                  >
                    <RefreshCw className="h-3.5 w-3.5" /> Replay Store-and-Forward Buffer
                  </Button>
                )}
              </CardContent>
            </Card>

            <Card className="md:col-span-2">
              <CardHeader className="pb-3">
                <CardTitle className="text-base flex items-center gap-2">
                  <Radio className="h-4 w-4 text-emerald-400" /> Connected Equipment Registry & Telemetry
                </CardTitle>
                <CardDescription className="text-xs">
                  BACnet/IP, Modbus TCP, and MQTT sensors with cryptographic provenance
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="border rounded-md divide-y text-xs max-h-56 overflow-y-auto">
                  {edgeData.devices.map((dev) => (
                    <div key={dev.deviceId} className="p-2.5 flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <Badge variant="outline" className="font-mono text-[10px]">{dev.protocol}</Badge>
                        <span className="font-medium text-foreground">{dev.deviceName}</span>
                        {dev.roomNumber && <span className="text-muted-foreground">Room {dev.roomNumber}</span>}
                      </div>
                      <div className="flex items-center gap-2">
                        {dev.isWriteAllowed ? (
                          <Badge variant="default" className="text-[10px] bg-emerald-600">Actuation Allowed</Badge>
                        ) : (
                          <Badge variant="destructive" className="text-[10px]">Read-Only Locked</Badge>
                        )}
                        <span className="text-[10px] text-muted-foreground">{dev.status}</span>
                      </div>
                    </div>
                  ))}
                </div>

                <div className="space-y-1.5">
                  <span className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                    Live Telemetry Stream:
                  </span>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
                    {edgeData.recentTelemetry.slice(0, 4).map((p) => (
                      <div key={p.packetId} className="p-2 rounded border bg-card/60 flex justify-between items-center">
                        <div>
                          <span className="font-medium">{p.metricName}</span>
                          <div className="text-[10px] text-muted-foreground truncate">{p.deviceId}</div>
                        </div>
                        <div className="text-right">
                          <span className="font-mono font-bold text-primary">{p.metricValue} {p.unit}</span>
                          <div className="text-[9px] text-muted-foreground font-mono">{p.provenanceHash.slice(0, 16)}...</div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        {/* TAB 3: Smart Room Controls */}
        <TabsContent value="comfort" className="space-y-4">
          <Card>
            <CardHeader className="pb-3">
              <div className="flex items-center justify-between">
                <div>
                  <CardTitle className="text-base flex items-center gap-2">
                    <Thermometer className="h-4 w-4 text-primary" /> Occupancy-Aware Smart Room Conditioning
                  </CardTitle>
                  <CardDescription className="text-xs">
                    Physical safety clamps [18.0°C - 28.0°C] with rate limiter (1.5°C/hr) and guest override precedence
                  </CardDescription>
                </div>
              </div>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="p-4 rounded-lg border bg-card/60 space-y-3 text-xs">
                  <h4 className="font-bold text-foreground">AI Automated Comfort Policy</h4>
                  <p className="text-muted-foreground text-[11px]">
                    Optimizes unoccupied rooms to eco setbacks and conditions arriving rooms to target temperatures.
                  </p>
                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <label className="text-[10px] text-muted-foreground">Select Room:</label>
                      <select
                        value={selectedRoom}
                        onChange={(e) => setSelectedRoom(e.target.value)}
                        className="w-full px-2 py-1 text-xs bg-muted/40 border rounded"
                      >
                        <option value="101">Room 101 (Occupied)</option>
                        <option value="304">Room 304 (Maintenance Blocked)</option>
                      </select>
                    </div>
                    <div>
                      <label className="text-[10px] text-muted-foreground">Desired Setpoint (°C):</label>
                      <input
                        type="number"
                        step="0.5"
                        value={targetCelsius}
                        onChange={(e) => setTargetCelsius(parseFloat(e.target.value))}
                        className="w-full px-2 py-1 text-xs bg-muted/40 border rounded"
                      />
                    </div>
                  </div>
                  <Button
                    size="sm"
                    className="w-full text-xs"
                    onClick={() => comfortPolicyMutation.mutate()}
                  >
                    Apply Automated Setback (With Safety Clamps)
                  </Button>
                </div>

                <div className="p-4 rounded-lg border bg-card/60 space-y-3 text-xs">
                  <h4 className="font-bold text-foreground">Guest Manual Override Simulator</h4>
                  <p className="text-muted-foreground text-[11px]">
                    Tests physical precedence: guest in-room adjustment immediately locks out AI setback for 4 hours.
                  </p>
                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <label className="text-[10px] text-muted-foreground">Room:</label>
                      <span className="block px-2 py-1 bg-muted/20 border rounded font-mono">Room {selectedRoom}</span>
                    </div>
                    <div>
                      <label className="text-[10px] text-muted-foreground">Guest Preferred Temp (°C):</label>
                      <input
                        type="number"
                        step="0.5"
                        value={manualCelsius}
                        onChange={(e) => setManualCelsius(parseFloat(e.target.value))}
                        className="w-full px-2 py-1 text-xs bg-muted/40 border rounded"
                      />
                    </div>
                  </div>
                  <Button
                    size="sm"
                    variant="outline"
                    className="w-full text-xs"
                    onClick={() => manualOverrideMutation.mutate()}
                  >
                    Simulate Guest Thermostat Interaction
                  </Button>
                </div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* TAB 4: Sustainability Analytics */}
        <TabsContent value="sustainability" className="space-y-4">
          <Card>
            <CardHeader className="pb-3">
              <div className="flex items-center justify-between">
                <div>
                  <CardTitle className="text-base flex items-center gap-2">
                    <Leaf className="h-4 w-4 text-emerald-400" /> Resource Consumption & GHG Emissions Accounting
                  </CardTitle>
                  <CardDescription className="text-xs">
                    Scope 1 & 2 carbon accounting with verified cryptographic telemetry provenance
                  </CardDescription>
                </div>
                <Button
                  size="sm"
                  onClick={() => runSustainabilityReport()}
                  disabled={isReporting}
                  className="gap-1 text-xs"
                >
                  <RefreshCw className={`h-3.5 w-3.5 ${isReporting ? 'animate-spin' : ''}`} /> Generate Report
                </Button>
              </div>
            </CardHeader>
            <CardContent className="space-y-4">
              {sustainabilityReport ? (
                <>
                  <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                    <div className="p-3 rounded border bg-card/60 space-y-1">
                      <span className="text-[10px] text-muted-foreground">Scope 1 Direct (Gas):</span>
                      <p className="text-base font-bold text-foreground">{sustainabilityReport.emissions.scope1DirectGasKgCo2e} kg CO2e</p>
                      <div className="text-[10px] text-muted-foreground">{sustainabilityReport.consumption.gasCubicMeters} m³ Natural Gas</div>
                    </div>

                    <div className="p-3 rounded border bg-card/60 space-y-1">
                      <span className="text-[10px] text-muted-foreground">Scope 2 Indirect (Electricity):</span>
                      <p className="text-base font-bold text-foreground">{sustainabilityReport.emissions.scope2IndirectElectricityKgCo2e} kg CO2e</p>
                      <div className="text-[10px] text-muted-foreground">{sustainabilityReport.consumption.electricityKwh.toLocaleString()} kWh (Grid)</div>
                    </div>

                    <div className="p-3 rounded border bg-card/60 space-y-1">
                      <span className="text-[10px] text-muted-foreground">Total Utility Spend:</span>
                      <p className="text-base font-bold text-foreground">${sustainabilityReport.financials.totalUtilityCostUsd.toLocaleString()}</p>
                      <div className="text-[10px] text-emerald-400">Saved: ${sustainabilityReport.financials.calculatedSavingsUsd.toLocaleString()}</div>
                    </div>

                    <div className="p-3 rounded border bg-card/60 space-y-1">
                      <span className="text-[10px] text-muted-foreground">Data Provenance:</span>
                      <div className="text-[10px] font-mono text-muted-foreground truncate">{sustainabilityReport.provenanceHash}</div>
                      <Badge variant="outline" className="text-[9px] border-emerald-500 text-emerald-400">Cryptographically Signed</Badge>
                    </div>
                  </div>
                </>
              ) : (
                <div className="text-center py-6 text-sm text-muted-foreground">
                  Click 'Generate Report' to compute monthly Scope 1 & 2 GHG emissions.
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        {/* TAB 5: Equipment Intelligence */}
        <TabsContent value="equipment" className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <Card>
              <CardHeader className="pb-3">
                <CardTitle className="text-base flex items-center gap-2">
                  <Wrench className="h-4 w-4 text-amber-400" /> Active Equipment Anomaly Tickets
                </CardTitle>
                <CardDescription className="text-xs">
                  Predictive maintenance flags based on COP degradation and sensor drift
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-3">
                {fleetData.tickets.map((tkt) => (
                  <div key={tkt.ticketId} className="p-3 rounded border border-amber-500/30 bg-card/60 space-y-2 text-xs">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <Badge variant={tkt.severity === 'CRITICAL' ? 'destructive' : 'outline'} className="text-[10px]">
                          {tkt.severity}
                        </Badge>
                        <span className="font-bold text-foreground">{tkt.equipmentName}</span>
                      </div>
                      <Badge variant="secondary" className="text-[10px]">{tkt.anomalyType}</Badge>
                    </div>
                    <p className="text-muted-foreground">{tkt.recommendedAction}</p>
                    <div className="p-2 rounded bg-muted/20 text-[10px] font-mono">
                      Confidence: {Math.round(tkt.confidenceScore * 100)}% · Detected: {new Date(tkt.detectedAt).toLocaleTimeString()}
                    </div>
                  </div>
                ))}
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="pb-3">
                <CardTitle className="text-base flex items-center gap-2">
                  <Activity className="h-4 w-4 text-primary" /> Central Chiller COP Evaluator
                </CardTitle>
                <CardDescription className="text-xs">
                  Real-time thermal efficiency: flags bio-fouling or refrigerant leaks
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-3 text-xs">
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="text-[10px] text-muted-foreground">Cooling Tonnage (TR):</label>
                    <input
                      type="number"
                      value={coolingTons}
                      onChange={(e) => setCoolingTons(parseFloat(e.target.value))}
                      className="w-full px-2 py-1 text-xs bg-muted/40 border rounded"
                    />
                  </div>
                  <div>
                    <label className="text-[10px] text-muted-foreground">Power Draw (kW):</label>
                    <input
                      type="number"
                      value={powerKw}
                      onChange={(e) => setPowerKw(parseFloat(e.target.value))}
                      className="w-full px-2 py-1 text-xs bg-muted/40 border rounded"
                    />
                  </div>
                </div>
                <Button
                  size="sm"
                  className="w-full text-xs"
                  onClick={() => evaluateChillerMutation.mutate()}
                >
                  Evaluate Chiller Coefficient of Performance
                </Button>
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        {/* TAB 6: Safety & Security */}
        <TabsContent value="security" className="space-y-4">
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-base flex items-center gap-2">
                <ShieldCheck className="h-4 w-4 text-emerald-400" /> Physical Safety Kernel & NISTIR 8259A Controls
              </CardTitle>
              <CardDescription className="text-xs">
                Hardware emergency stop, cryptographic command nonces, and life-safety write lockouts
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4 text-xs">
              <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                <div className="p-3 rounded border bg-card/60 space-y-1.5">
                  <span className="font-semibold text-foreground">Life-Safety Equipment:</span>
                  <div className="text-rose-400 font-bold flex items-center gap-1">
                    <Lock className="h-3.5 w-3.5" /> Immutable Read-Only Lock
                  </div>
                  <p className="text-[10px] text-muted-foreground">
                    Fire alarm panels, smoke evacuation, and stairwell doors are permanently immune to AI control.
                  </p>
                </div>

                <div className="p-3 rounded border bg-card/60 space-y-1.5">
                  <span className="font-semibold text-foreground">Command Verification:</span>
                  <div className="text-emerald-400 font-bold flex items-center gap-1">
                    <CheckCircle2 className="h-3.5 w-3.5" /> Ed25519 Signed + Monotonic Nonce
                  </div>
                  <p className="text-[10px] text-muted-foreground">
                    Replay attacks and expired commands (&gt;5 min TTL) are blocked by the gateway kernel.
                  </p>
                </div>

                <div className="p-3 rounded border bg-card/60 space-y-1.5">
                  <span className="font-semibold text-foreground">Two-Person Rule:</span>
                  <div className="text-blue-400 font-bold flex items-center gap-1">
                    <ShieldCheck className="h-3.5 w-3.5" /> Enforced for Central Plant
                  </div>
                  <p className="text-[10px] text-muted-foreground">
                    Central chiller shutdowns require separate initiator and reviewer approval.
                  </p>
                </div>
              </div>

              <div className="p-3 rounded border border-rose-500/30 bg-rose-950/10 space-y-2">
                <span className="font-bold text-rose-300 flex items-center gap-1.5">
                  <ShieldAlert className="h-4 w-4" /> Scoped Physical Emergency Stop
                </span>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  <select
                    value={stopScope}
                    onChange={(e) => setStopScope(e.target.value as any)}
                    className="px-2 py-1 bg-muted/40 border rounded text-xs"
                  >
                    <option value="PROPERTY">Property Scope (Grand Horizon)</option>
                    <option value="EQUIPMENT_CATEGORY">Equipment Category (HVAC Only)</option>
                    <option value="GLOBAL">Global Fleet Halt</option>
                  </select>
                  <input
                    type="text"
                    value={stopReason}
                    onChange={(e) => setStopReason(e.target.value)}
                    placeholder="Reason for physical halt"
                    className="px-2 py-1 bg-muted/40 border rounded text-xs"
                  />
                </div>
                <Button
                  size="sm"
                  variant="destructive"
                  className="w-full text-xs"
                  onClick={() => triggerStopMutation.mutate()}
                >
                  Activate Physical Emergency Stop (&lt;100ms Halt)
                </Button>
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}
