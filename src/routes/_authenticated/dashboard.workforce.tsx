// AI HOTEL OS — PHASE 13 V2
// Enterprise Workforce Command Center & Global Human Capital Management

import { createFileRoute } from '@tanstack/react-router';
import { useState } from 'react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import {
  Users,
  Calendar,
  Clock,
  CheckCircle2,
  AlertTriangle,
  RefreshCw,
  DollarSign,
  ShieldCheck,
  FileText,
  UserCheck,
  Building,
  ArrowRight,
  Award,
  AlertCircle,
  Cpu,
  Layers,
  Repeat,
  Share2,
  Lock,
  Sparkles,
} from 'lucide-react';

export const Route = createFileRoute('/_authenticated/dashboard/workforce')({
  component: WorkforceCommandCenterPage,
});

function WorkforceCommandCenterPage() {
  const [activeTab, setActiveTab] = useState('roster');

  // Simulated live roster state
  const [shifts] = useState([
    {
      id: 'sh_01',
      employeeName: 'Elena Rostova',
      department: 'FRONT_DESK',
      role: 'Front Desk Lead',
      shiftCode: 'MORNING_07_15',
      time: '07:00 - 15:00',
      hours: 8,
      status: 'SCHEDULED',
      isOvernight: false,
    },
    {
      id: 'sh_02',
      employeeName: 'Marcus Vance',
      department: 'HOUSEKEEPING',
      role: 'Housekeeping Supervisor',
      shiftCode: 'DAY_08_16',
      time: '08:00 - 16:00',
      hours: 8,
      status: 'SCHEDULED',
      isOvernight: false,
    },
    {
      id: 'sh_03',
      employeeName: 'Chef Antoine Laurent',
      department: 'KITCHEN',
      role: 'Executive Sous Chef',
      shiftCode: 'EVENING_15_23',
      time: '15:00 - 23:00',
      hours: 8,
      status: 'SCHEDULED',
      isOvernight: false,
    },
    {
      id: 'sh_04',
      employeeName: 'David Kim',
      department: 'SECURITY',
      role: 'Night Security Guard',
      shiftCode: 'NIGHT_23_07',
      time: '23:00 - 07:00 (+1)',
      hours: 8,
      status: 'SCHEDULED',
      isOvernight: true,
    },
  ]);

  const [attendanceExceptions, setAttendanceExceptions] = useState([
    {
      id: 'ts_ex_01',
      employeeName: 'Carlos Rivera',
      workDate: 'Today',
      issue: 'Missed Clock-Out Punch',
      clockInTime: '08:02 AM',
      clockOutTime: 'Missing',
      status: 'DISPUTED',
    },
  ]);

  const handlePublishRoster = () => {
    toast.success('Weekly shift roster published! Change notifications dispatched to staff app.');
  };

  const handleApproveCorrection = (id: string) => {
    setAttendanceExceptions((prev) => prev.filter((ex) => ex.id !== id));
    toast.success('Timesheet correction approved. Reconciled hours updated.');
  };

  const handleExportPayroll = () => {
    toast.success('Payroll input batch exported to clearinghouse adapter with verified idempotency key.');
  };

  return (
    <div className="flex flex-col gap-6 p-8 max-w-7xl mx-auto">
      {/* Header */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 bg-card border rounded-xl p-6 shadow-sm">
        <div>
          <div className="flex items-center gap-3">
            <h1 className="text-2xl font-bold tracking-tight">Global Workforce Operations Command Center</h1>
            <Badge variant="outline" className="bg-primary/10 text-primary border-primary/20">
              Phase 13 V2
            </Badge>
            <Badge variant="outline" className="bg-emerald-500/10 text-emerald-600 border-emerald-500/20">
              <ShieldCheck className="w-3 h-3 mr-1" /> Labor Policy Governed
            </Badge>
          </div>
          <p className="text-muted-foreground mt-1 text-sm">
            Staffing Digital Twin, Constraint Optimization (Plan A/B/C), Attendance Integrity, Payroll Reconciliation & Confidential HR
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="outline" size="sm" onClick={() => toast.success('Telemetry synchronized with operations')}>
            <RefreshCw className="w-4 h-4 mr-1.5" /> Refresh Twin
          </Button>
          <Button size="sm" onClick={handlePublishRoster}>
            <Calendar className="w-4 h-4 mr-1.5" /> Publish Roster
          </Button>
        </div>
      </div>

      {/* Metrics Grid */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <Card>
          <CardHeader className="pb-2">
            <CardDescription className="flex items-center justify-between text-xs">
              <span>Active Hotel Staff</span>
              <Users className="w-4 h-4 text-primary" />
            </CardDescription>
            <CardTitle className="text-2xl font-bold">142</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-xs text-muted-foreground flex items-center gap-1">
              <UserCheck className="w-3.5 h-3.5 text-emerald-500" />
              <span>Across 6 Departments · 2 Properties</span>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardDescription className="flex items-center justify-between text-xs">
              <span>Staffing Twin Coverage</span>
              <CheckCircle2 className="w-4 h-4 text-emerald-500" />
            </CardDescription>
            <CardTitle className="text-2xl font-bold">100%</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-xs text-emerald-600 flex items-center gap-1">
              <span>Zero shortage risk across 24h</span>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardDescription className="flex items-center justify-between text-xs">
              <span>Attendance Integrity</span>
              <Clock className="w-4 h-4 text-blue-500" />
            </CardDescription>
            <CardTitle className="text-2xl font-bold">99.4%</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-xs text-amber-600 flex items-center gap-1">
              <AlertTriangle className="w-3.5 h-3.5" />
              <span>1 dispute under review</span>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardDescription className="flex items-center justify-between text-xs">
              <span>Labor Budget Variance</span>
              <DollarSign className="w-4 h-4 text-emerald-500" />
            </CardDescription>
            <CardTitle className="text-2xl font-bold">-1.8%</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-xs text-emerald-600 flex items-center gap-1">
              <span>Under budget by ₹1,42,000</span>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Tabs Section */}
      <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-4">
        <TabsList className="bg-muted/60 p-1 flex-wrap">
          <TabsTrigger value="roster" className="text-xs">
            <Calendar className="w-3.5 h-3.5 mr-1.5" /> Shift Rosters
          </TabsTrigger>
          <TabsTrigger value="digital-twin" className="text-xs">
            <Cpu className="w-3.5 h-3.5 mr-1.5" /> Staffing Twin 2.0
          </TabsTrigger>
          <TabsTrigger value="optimizer" className="text-xs">
            <Layers className="w-3.5 h-3.5 mr-1.5" /> Optimizer (Plans A/B/C)
          </TabsTrigger>
          <TabsTrigger value="marketplace" className="text-xs">
            <Repeat className="w-3.5 h-3.5 mr-1.5" /> Shift Marketplace
          </TabsTrigger>
          <TabsTrigger value="cross-property" className="text-xs">
            <Share2 className="w-3.5 h-3.5 mr-1.5" /> Cross-Hotel Relief
          </TabsTrigger>
          <TabsTrigger value="payroll" className="text-xs">
            <DollarSign className="w-3.5 h-3.5 mr-1.5" /> Payroll Reconciliation
          </TabsTrigger>
          <TabsTrigger value="tips" className="text-xs">
            <Award className="w-3.5 h-3.5 mr-1.5" /> Tips & Tronc
          </TabsTrigger>
          <TabsTrigger value="cases" className="text-xs">
            <Lock className="w-3.5 h-3.5 mr-1.5" /> Confidential HR & Safety
          </TabsTrigger>
        </TabsList>

        {/* 1. Roster Tab */}
        <TabsContent value="roster" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle className="text-base">Weekly Department Shift Roster</CardTitle>
              <CardDescription>
                Deterministic constraint satisfaction honoring India 4 Labour Codes 2025/2026 and EU Working Time Directive.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-3">
                {shifts.map((s) => (
                  <div
                    key={s.id}
                    className="flex flex-col md:flex-row items-start md:items-center justify-between p-4 border rounded-lg gap-4"
                  >
                    <div className="space-y-1">
                      <div className="flex items-center gap-2">
                        <span className="font-semibold text-sm">{s.employeeName}</span>
                        <Badge variant="secondary" className="text-xs">
                          {s.department}
                        </Badge>
                        <Badge variant="outline" className="text-xs">
                          {s.role}
                        </Badge>
                        {s.isOvernight && (
                          <Badge className="bg-purple-500/10 text-purple-600 border-purple-500/20 text-xs">
                            Overnight Shift
                          </Badge>
                        )}
                      </div>
                      <div className="text-xs text-muted-foreground flex items-center gap-3">
                        <span>{s.time}</span>
                        <span>•</span>
                        <span>{s.hours} Hours</span>
                        <span>•</span>
                        <span className="text-emerald-600 font-medium">Rest interval verified (&gt;12h)</span>
                      </div>
                    </div>

                    <div className="flex items-center gap-2">
                      <Badge variant="outline" className="bg-emerald-500/10 text-emerald-600 border-emerald-500/20">
                        Scheduled
                      </Badge>
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* 2. Staffing Twin 2.0 Tab */}
        <TabsContent value="digital-twin" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle className="text-base">Live Workforce Coverage Twin</CardTitle>
              <CardDescription>
                Derived presence telemetry vs forecast workload across operational horizons.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-xs">
                <div className="p-3 border rounded-lg bg-muted/30">
                  <div className="font-semibold text-sm">Front Desk</div>
                  <div className="mt-1 text-muted-foreground">Scheduled: 4 · Present: 4 · Forecast Demand: 4</div>
                  <Badge variant="outline" className="mt-2 bg-emerald-500/10 text-emerald-600">Risk: LOW</Badge>
                </div>
                <div className="p-3 border rounded-lg bg-muted/30">
                  <div className="font-semibold text-sm">Housekeeping</div>
                  <div className="mt-1 text-muted-foreground">Scheduled: 12 · Present: 12 · Forecast Demand: 11</div>
                  <Badge variant="outline" className="mt-2 bg-emerald-500/10 text-emerald-600">Risk: LOW</Badge>
                </div>
                <div className="p-3 border rounded-lg bg-muted/30">
                  <div className="font-semibold text-sm">Kitchen & Banquet</div>
                  <div className="mt-1 text-muted-foreground">Scheduled: 8 · Present: 8 · Forecast Demand: 8</div>
                  <Badge variant="outline" className="mt-2 bg-emerald-500/10 text-emerald-600">Risk: LOW</Badge>
                </div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* 3. Optimizer Plans Tab */}
        <TabsContent value="optimizer" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle className="text-base">Multi-Objective Optimization Plans (CP-SAT Solver)</CardTitle>
              <CardDescription>
                Three feasible alternatives evaluated under non-relaxable hard labor constraints.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-3">
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="p-4 border rounded-lg space-y-2 border-primary/40 bg-primary/5">
                  <Badge className="bg-primary text-primary-foreground text-xs">Plan A: Max Coverage</Badge>
                  <div className="text-sm font-bold">100% Shift Coverage</div>
                  <div className="text-xs text-muted-foreground">Cost: ₹2,40,000 · Overtime: 0h · Fairness: 88%</div>
                  <p className="text-xs text-muted-foreground pt-1">Maximizes department service fulfillment.</p>
                </div>
                <div className="p-4 border rounded-lg space-y-2">
                  <Badge variant="secondary" className="text-xs">Plan B: Min Cost</Badge>
                  <div className="text-sm font-bold">96% Coverage · -8% Cost</div>
                  <div className="text-xs text-muted-foreground">Cost: ₹2,21,000 · Overtime: 0h · Fairness: 82%</div>
                  <p className="text-xs text-muted-foreground pt-1">Minimizes labor cost by deploying base-tier rates.</p>
                </div>
                <div className="p-4 border rounded-lg space-y-2">
                  <Badge variant="secondary" className="text-xs">Plan C: Continuity</Badge>
                  <div className="text-sm font-bold">98% Coverage · High Fairness</div>
                  <div className="text-xs text-muted-foreground">Cost: ₹2,35,000 · Overtime: 0h · Fairness: 95%</div>
                  <p className="text-xs text-muted-foreground pt-1">Maximizes employee availability preferences.</p>
                </div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* 4. Shift Marketplace Tab */}
        <TabsContent value="marketplace" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle className="text-base">Shift Marketplace & Voluntary Swaps</CardTitle>
              <CardDescription>
                Peer swaps require counterparty acceptance, labor policy re-validation, and manager approval before publication.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="p-4 border rounded-lg text-xs space-y-2 bg-muted/20">
                <div className="flex justify-between font-semibold">
                  <span>Swap Request #SWP-1092</span>
                  <Badge variant="outline" className="bg-blue-500/10 text-blue-600">PENDING_MANAGER_APPROVAL</Badge>
                </div>
                <div>Initiator: Elena Rostova (Morning) · Peer: Priya Sharma (Evening)</div>
                <div className="text-emerald-600 font-medium">Policy Check: PASS (14h rest interval verified)</div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* 5. Cross-Property Relief Tab */}
        <TabsContent value="cross-property" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle className="text-base">Cross-Hotel Relief Staffing & Cost Allocation</CardTitle>
              <CardDescription>
                Coordinates temporary relief staffing between properties sharing the same corporate legal employer.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="p-4 border rounded-lg text-xs space-y-2 bg-muted/20">
                <div className="flex justify-between font-semibold">
                  <span>Relief Request #REL-402 · Hotel Delhi &rarr; Hotel Gurgaon</span>
                  <Badge variant="outline" className="bg-emerald-500/10 text-emerald-600">APPROVED</Badge>
                </div>
                <div>2 Banquet Servers allocated for Weekend Gala · Cumulative weekly hours verified (&lt;48h)</div>
                <div className="text-muted-foreground">Cost Center: CC_BANQUET_GURGAON debited, clearing account credited.</div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* 6. Payroll Tab */}
        <TabsContent value="payroll" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle className="text-base">Payroll Reconciliation & Clearinghouse Export</CardTitle>
              <CardDescription>
                Verified regular hours, approved overtime, and minor-unit wage calculations. Approved != Paid.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-3">
              <div className="p-4 border rounded-lg space-y-2 text-xs bg-muted/40">
                <div className="flex justify-between font-semibold text-sm">
                  <span>Pay Period: Nov 01 - Nov 15</span>
                  <Badge variant="outline" className="bg-blue-500/10 text-blue-600 border-blue-500/20">
                    Ready for Export
                  </Badge>
                </div>
                <div className="grid grid-cols-3 gap-2 pt-2 border-t text-muted-foreground">
                  <div>Regular Hours: 4,520h</div>
                  <div>Approved Overtime: 142h</div>
                  <div>Gross Wages: ₹34,25,000</div>
                </div>
                <div className="pt-2">
                  <Button size="sm" onClick={handleExportPayroll}>
                    Export Batch to Payroll Clearinghouse
                  </Button>
                </div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* 7. Tips & Tronc Tab */}
        <TabsContent value="tips" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle className="text-base">Tip Pools & Tronc Distribution</CardTitle>
              <CardDescription>
                Transparent distribution based on hours worked with penny/paise rounding reconciliation.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="p-4 border rounded-lg text-xs space-y-2 bg-muted/20">
                <div className="flex justify-between font-semibold">
                  <span>Restaurant Tip Pool (Nov 15)</span>
                  <Badge variant="outline" className="bg-emerald-500/10 text-emerald-600">CALCULATED</Badge>
                </div>
                <div>Collected: ₹1,50,000 · Distributed: ₹1,49,996 · Rounding Escrow: ₹4</div>
                <div className="text-muted-foreground">Residual paise credited to rounding escrow balance without loss.</div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* 8. Confidential Cases & Safety Tab */}
        <TabsContent value="cases" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle className="text-base">Confidential Employee Cases & Workplace Safety</CardTitle>
              <CardDescription>
                Whistleblower & POSH protection strictly isolated from accused supervisors. Fatigue risk monitors.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="p-4 border rounded-lg space-y-2 text-xs">
                <div className="flex items-center justify-between font-semibold">
                  <span>Segregated Whistleblower & Grievance Shield</span>
                  <Badge variant="outline" className="bg-emerald-500/10 text-emerald-600">
                    Confidential
                  </Badge>
                </div>
                <p className="text-muted-foreground">
                  Accused line managers are strictly denied access to query or inspect case logs. Dedicated access grants are required for Internal Complaints Committee members.
                </p>
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}
