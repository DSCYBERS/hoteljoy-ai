// AI HOTEL OS — PHASE 12 V2 ULTIMATE
// Enterprise Staff Workspace: Guest Experience Command Center

import { createFileRoute } from '@tanstack/react-router';
import { useState } from 'react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import {
  Sparkles,
  ShieldCheck,
  AlertTriangle,
  RefreshCw,
  Clock,
  CheckCircle2,
  Users,
  Compass,
  Utensils,
  Bot,
  Lock,
  ArrowRight,
  UserCheck,
  Building,
  DollarSign
} from 'lucide-react';

export const Route = createFileRoute('/_authenticated/dashboard/guest-experience-v2')({
  component: GuestExperienceV2StaffDashboard,
});

function GuestExperienceV2StaffDashboard() {
  const [activeTab, setActiveTab] = useState('readiness');

  // Simulated live operations state
  const [arrivals, setArrivals] = useState([
    {
      reservationId: 'RES-4028',
      guestName: 'Eleanor Vance',
      roomNumber: '402',
      roomType: 'Executive Suite',
      status: 'AT_RISK',
      guestEta: '14:30',
      cleanEta: '14:45',
      isVip: true,
      alternativeRooms: ['406', '502'],
    },
    {
      reservationId: 'RES-4029',
      guestName: 'Marcus Sterling',
      roomNumber: '310',
      roomType: 'Deluxe King',
      status: 'READY_FOR_CHECKIN',
      guestEta: '15:15',
      cleanEta: '13:30',
      isVip: false,
      alternativeRooms: [],
    },
    {
      reservationId: 'RES-4030',
      guestName: 'Dr. Sarah Chen',
      roomNumber: '614',
      roomType: 'Penthouse Bayview',
      status: 'ON_TRACK',
      guestEta: '16:00',
      cleanEta: '15:10',
      isVip: true,
      alternativeRooms: ['618'],
    },
  ]);

  const [workflows, setWorkflows] = useState([
    {
      id: 'wf_vip_901',
      title: 'VIP Anniversary Welcome Package',
      guest: 'No guest assigned',
      currentStep: 'Step 2: Housekeeping (Floral arrangement & evening turndown)',
      slaMinutes: 20,
      isEscalated: false,
    },
    {
      id: 'wf_spa_902',
      title: 'In-Suite Champagne & Caviar Service',
      guest: 'Marcus Sterling (Room 310)',
      currentStep: 'Step 1: Concierge (Vintage bottle selection)',
      slaMinutes: 15,
      isEscalated: false,
    },
  ]);

  const handleReassign = (resId: string, targetRoom: string) => {
    setArrivals((prev) =>
      prev.map((a) =>
        a.reservationId === resId
          ? {
              ...a,
              roomNumber: targetRoom,
              status: 'READY_FOR_CHECKIN',
              cleanEta: 'Inspected & Ready',
            }
          : a
      )
    );
    toast.success(`Reservation ${resId} reassigned to Clean Room ${targetRoom}`);
  };

  const handlePriorityCleaning = (roomNumber: string) => {
    toast.info(`Priority housekeeping dispatch sent for Room ${roomNumber}`);
  };

  return (
    <div className="flex flex-col gap-6 p-8 max-w-7xl mx-auto">
      {/* Header */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 bg-card border rounded-xl p-6 shadow-sm">
        <div>
          <div className="flex items-center gap-3">
            <h1 className="text-2xl font-bold tracking-tight">Guest Experience Command Center</h1>
            <Badge variant="outline" className="bg-primary/10 text-primary border-primary/20">
              Phase 12 V2 Ultimate
            </Badge>
            <Badge variant="outline" className="bg-emerald-500/10 text-emerald-600 border-emerald-500/20">
              <ShieldCheck className="w-3 h-3 mr-1" /> Zero-Trust Guest OS
            </Badge>
          </div>
          <p className="text-muted-foreground mt-1 text-sm">
            Unified Guest Identity Trust Graph, Predictive Arrival Readiness & Multi-Agent Concierge Network
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="outline" size="sm" onClick={() => toast.success('Telemetry synchronized with PMS')}>
            <RefreshCw className="w-4 h-4 mr-1.5" /> Refresh Telemetry
          </Button>
        </div>
      </div>

      {/* Metrics Grid */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <Card>
          <CardHeader className="pb-2">
            <CardDescription className="flex items-center justify-between text-xs">
              <span>Identity Trust Nodes</span>
              <Users className="w-4 h-4 text-primary" />
            </CardDescription>
            <CardTitle className="text-2xl font-bold">1,482</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-xs text-muted-foreground flex items-center gap-1">
              <UserCheck className="w-3.5 h-3.5 text-emerald-500" />
              <span>99.4% Verified Primary & Companions</span>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardDescription className="flex items-center justify-between text-xs">
              <span>Arrival Readiness</span>
              <Compass className="w-4 h-4 text-emerald-500" />
            </CardDescription>
            <CardTitle className="text-2xl font-bold">96.8%</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-xs text-amber-600 flex items-center gap-1">
              <AlertTriangle className="w-3.5 h-3.5" />
              <span>1 Arrival at turnaround risk</span>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardDescription className="flex items-center justify-between text-xs">
              <span>Multi-Dept Workflows</span>
              <Utensils className="w-4 h-4 text-blue-500" />
            </CardDescription>
            <CardTitle className="text-2xl font-bold">24 Active</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-xs text-muted-foreground flex items-center gap-1">
              <Clock className="w-3.5 h-3.5 text-blue-500" />
              <span>Avg SLA Completion: 14 mins</span>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardDescription className="flex items-center justify-between text-xs">
              <span>Express Settlement</span>
              <DollarSign className="w-4 h-4 text-emerald-500" />
            </CardDescription>
            <CardTitle className="text-2xl font-bold">100%</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-xs text-emerald-600 flex items-center gap-1">
              <CheckCircle2 className="w-3.5 h-3.5" />
              <span>Zero Folio Discrepancies</span>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Tabs Section */}
      <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-4">
        <TabsList className="bg-muted/60 p-1">
          <TabsTrigger value="readiness" className="text-xs">
            <Compass className="w-3.5 h-3.5 mr-1.5" /> Arrival Readiness Intelligence
          </TabsTrigger>
          <TabsTrigger value="workflows" className="text-xs">
            <Building className="w-3.5 h-3.5 mr-1.5" /> Multi-Department Service Commerce
          </TabsTrigger>
          <TabsTrigger value="ai-concierge" className="text-xs">
            <Bot className="w-3.5 h-3.5 mr-1.5" /> AI Concierge & Action Gate
          </TabsTrigger>
          <TabsTrigger value="privacy" className="text-xs">
            <Lock className="w-3.5 h-3.5 mr-1.5" /> Privacy Vault & Erasure Ledger
          </TabsTrigger>
        </TabsList>

        {/* 1. Arrival Readiness Tab */}
        <TabsContent value="readiness" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle className="text-base">Real-Time Arrival Pacing & Room Assignment Risk</CardTitle>
              <CardDescription>
                Telemetry from Phase 9 demand curves and Phase 10 IoT climate pre-conditioning.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-3">
                {arrivals.map((arr) => (
                  <div
                    key={arr.reservationId}
                    className="flex flex-col md:flex-row items-start md:items-center justify-between p-4 border rounded-lg gap-4"
                  >
                    <div className="space-y-1">
                      <div className="flex items-center gap-2">
                        <span className="font-semibold text-sm">{arr.guestName}</span>
                        <Badge variant="secondary" className="text-xs">
                          {arr.reservationId}
                        </Badge>
                        {arr.isVip && (
                          <Badge className="bg-amber-500/10 text-amber-600 border-amber-500/20 text-xs">
                            <Sparkles className="w-3 h-3 mr-1" /> VIP Guest
                          </Badge>
                        )}
                      </div>
                      <div className="text-xs text-muted-foreground flex items-center gap-3">
                        <span>Room {arr.roomNumber} ({arr.roomType})</span>
                        <span>•</span>
                        <span>Guest ETA: {arr.guestEta}</span>
                        <span>•</span>
                        <span>Housekeeping: {arr.cleanEta}</span>
                      </div>
                    </div>

                    <div className="flex items-center gap-3 w-full md:w-auto justify-between md:justify-end">
                      <Badge
                        variant="outline"
                        className={
                          arr.status === 'READY_FOR_CHECKIN'
                            ? 'bg-emerald-500/10 text-emerald-600 border-emerald-500/20'
                            : arr.status === 'AT_RISK'
                            ? 'bg-red-500/10 text-red-600 border-red-500/20 animate-pulse'
                            : 'bg-blue-500/10 text-blue-600 border-blue-500/20'
                        }
                      >
                        {arr.status === 'READY_FOR_CHECKIN'
                          ? 'Ready for Check-In'
                          : arr.status === 'AT_RISK'
                          ? 'Turnaround Risk'
                          : 'On Track'}
                      </Badge>

                      {arr.status === 'AT_RISK' && arr.alternativeRooms.length > 0 && (
                        <div className="flex items-center gap-2">
                          <Button
                            size="sm"
                            variant="destructive"
                            onClick={() => handlePriorityCleaning(arr.roomNumber)}
                          >
                            Priority Dispatch
                          </Button>
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => handleReassign(arr.reservationId, arr.alternativeRooms[0])}
                          >
                            Reassign to Room {arr.alternativeRooms[0]}
                          </Button>
                        </div>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* 2. Workflows Tab */}
        <TabsContent value="workflows" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle className="text-base">Active Multi-Department Service Deliveries</CardTitle>
              <CardDescription>
                Synchronized sequential handoffs between Concierge, Housekeeping, and Food & Beverage.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-3">
                {workflows.map((wf) => (
                  <div key={wf.id} className="p-4 border rounded-lg space-y-2">
                    <div className="flex items-center justify-between">
                      <h4 className="font-semibold text-sm">{wf.title}</h4>
                      <Badge variant="outline" className="bg-primary/10 text-primary">
                        SLA: {wf.slaMinutes}m
                      </Badge>
                    </div>
                    <p className="text-xs text-muted-foreground">{wf.guest}</p>
                    <div className="p-2.5 bg-muted/40 rounded border text-xs flex items-center justify-between">
                      <span>{wf.currentStep}</span>
                      <Button
                        size="sm"
                        variant="secondary"
                        className="h-7 text-xs"
                        onClick={() => toast.success(`Step marked completed for ${wf.id}`)}
                      >
                        Complete Step <ArrowRight className="w-3 h-3 ml-1" />
                      </Button>
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* 3. AI Concierge Tab */}
        <TabsContent value="ai-concierge" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle className="text-base">AI Concierge Fleet & Safety Action Gate</CardTitle>
              <CardDescription>
                Specialist sub-agents operate under advisory mode; monetary charges require guest action cards.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="p-4 border rounded-lg space-y-2">
                  <h4 className="text-sm font-semibold flex items-center gap-1.5">
                    <Bot className="w-4 h-4 text-primary" /> Specialist Agents Routing
                  </h4>
                  <ul className="text-xs text-muted-foreground space-y-1">
                    <li>• ArrivalAssistant: Directions, luggage drop, parking</li>
                    <li>• DiningAssistant: Menus, dietary filters, quote builder</li>
                    <li>• SupportRecovery: Issue detection, duty manager handoff</li>
                    <li>• CheckoutAssistant: Express checkout, late checkout extension</li>
                  </ul>
                </div>
                <div className="p-4 border rounded-lg space-y-2">
                  <h4 className="text-sm font-semibold flex items-center gap-1.5">
                    <ShieldCheck className="w-4 h-4 text-emerald-600" /> Action Confirmation Gate
                  </h4>
                  <p className="text-xs text-muted-foreground">
                    Zero Direct Mutation: Folio billing, room key issuance, and refunds are gated behind cryptographic confirmation tokens.
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* 4. Privacy Vault Tab */}
        <TabsContent value="privacy" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle className="text-base">Guest Privacy Command Center & GDPR/CCPA Vault</CardTitle>
              <CardDescription>
                Sovereign guest consent controls with immutable statutory 7-year fiscal compliance preservation.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="p-4 border rounded-lg space-y-2 text-xs">
                <div className="flex items-center justify-between font-semibold">
                  <span>Erasure Policy Invariant</span>
                  <Badge variant="outline" className="bg-emerald-500/10 text-emerald-600">
                    Compliant
                  </Badge>
                </div>
                <p className="text-muted-foreground">
                  Active in-house guests cannot execute erasure until stay completion and folio settlement. Post-checkout erasures pseudonymize PII while retaining ledger invoice records.
                </p>
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}
