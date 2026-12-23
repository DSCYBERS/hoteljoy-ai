// AI HOTEL OS — PHASE 22
// Global Hotel Development Execution & Construction Command Center
// Capital Expenditure Controls, Master Schedule Milestones & Pre-Opening Transition

import { createFileRoute } from '@tanstack/react-router';
import { useState } from 'react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import {
  HardHat,
  Building2,
  Calendar,
  DollarSign,
  AlertTriangle,
  ShieldCheck,
  CheckCircle2,
  Clock,
  ArrowUpRight,
  TrendingUp,
  FileCheck2,
  Lock,
  Layers,
  Sparkles,
} from 'lucide-react';

export const Route = createFileRoute('/_authenticated/development/overview')({
  component: DevelopmentOverviewPage,
});

function DevelopmentOverviewPage() {
  const [selectedTab, setSelectedTab] = useState('portfolio');

  return (
    <div className="flex flex-col gap-6 p-6 max-w-7xl mx-auto">
      {/* Header Banner */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 bg-slate-900 text-white p-6 rounded-xl border border-slate-800 shadow-sm">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <Badge variant="outline" className="text-amber-400 border-amber-500/40 bg-amber-500/10">
              Phase 22 · Construction & Pre-Opening OS
            </Badge>
            <Badge variant="outline" className="text-emerald-400 border-emerald-500/40 bg-emerald-500/10">
              Project Controls Active
            </Badge>
          </div>
          <h1 className="text-2xl font-bold tracking-tight">Global Hotel Development Command</h1>
          <p className="text-sm text-slate-400">
            Construction Project Controls, Contractor Governance, Commissioning & Pre-Opening Handover
          </p>
        </div>
        <div className="flex items-center gap-3">
          <Button
            variant="outline"
            className="border-slate-700 bg-slate-800 text-white hover:bg-slate-700 text-xs"
            onClick={() => toast.info('Refreshed CPM schedules and contract commitment ledgers')}
          >
            Refresh Controls
          </Button>
          <Button
            className="bg-amber-600 hover:bg-amber-500 text-white text-xs font-semibold"
            onClick={() => toast.success('New Project Charter intake opened')}
          >
            + New Development
          </Button>
        </div>
      </div>

      {/* Mandatory Construction & Life-Safety Warning */}
      <div className="flex items-start gap-3 p-4 bg-amber-950/30 border border-amber-600/30 rounded-lg text-amber-200 text-xs leading-relaxed">
        <AlertTriangle className="w-5 h-5 text-amber-400 shrink-0 mt-0.5" />
        <div>
          <span className="font-semibold text-amber-300 uppercase tracking-wider block mb-0.5">
            Physical Reality & Statutory Authority Governance Notice
          </span>
          A software task marked complete does not constitute proof that physical construction is finished
          or that life-safety systems are safe. Building permits, certificates of occupancy, and fire approvals
          must originate from accredited statutory authorities. AI tools cannot authorize structural pours,
          override fire dampers, or certify physical occupancy.
        </div>
      </div>

      {/* KPI Cards Strip */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <Card className="bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800">
          <CardHeader className="pb-2">
            <CardDescription className="text-xs uppercase font-semibold text-slate-500">
              Total Active CapEx Budget
            </CardDescription>
            <CardTitle className="text-2xl font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <DollarSign className="w-6 h-6 text-emerald-500" />
              $48.2M
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-xs text-slate-500 flex items-center gap-1">
              <span className="text-emerald-600 font-medium">$14.5M</span> committed in Project Horizon
            </p>
          </CardContent>
        </Card>

        <Card className="bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800">
          <CardHeader className="pb-2">
            <CardDescription className="text-xs uppercase font-semibold text-slate-500">
              Contract Commitments
            </CardDescription>
            <CardTitle className="text-2xl font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <FileCheck2 className="w-6 h-6 text-blue-500" />
              $12.98M
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-xs text-slate-500">
              FIDIC Silver · $640k (5%) retention held
            </p>
          </CardContent>
        </Card>

        <Card className="bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800">
          <CardHeader className="pb-2">
            <CardDescription className="text-xs uppercase font-semibold text-slate-500">
              CPM Critical Path Duration
            </CardDescription>
            <CardTitle className="text-2xl font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <Clock className="w-6 h-6 text-amber-500" />
              170 Days
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-xs text-slate-500">
              Deterministic forward/backward pass calculated
            </p>
          </CardContent>
        </Card>

        <Card className="bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800">
          <CardHeader className="pb-2">
            <CardDescription className="text-xs uppercase font-semibold text-slate-500">
              Opening Readiness Gates
            </CardDescription>
            <CardTitle className="text-2xl font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <ShieldCheck className="w-6 h-6 text-purple-500" />
              12 / 12 Verified
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-xs text-slate-500">
              City CO & Life-Safety approvals certified
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Tabs */}
      <Tabs value={selectedTab} onValueChange={setSelectedTab} className="w-full">
        <TabsList className="grid grid-cols-2 w-full max-w-sm">
          <TabsTrigger value="portfolio">Active Developments</TabsTrigger>
          <TabsTrigger value="horizon">Project Horizon (120 Keys)</TabsTrigger>
        </TabsList>

        <TabsContent value="portfolio" className="space-y-4 mt-4">
          <Card className="border-slate-200 dark:border-slate-800">
            <CardHeader>
              <div className="flex justify-between items-center">
                <div>
                  <CardTitle className="text-base">Development & Conversion Portfolio</CardTitle>
                  <CardDescription className="text-xs">
                    Multi-property construction schedules linked to Phase 21 investments
                  </CardDescription>
                </div>
                <Badge variant="secondary">3 Active Projects</Badge>
              </div>
            </CardHeader>
            <CardContent>
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs border-collapse">
                  <thead>
                    <tr className="border-b border-slate-200 dark:border-slate-800 text-slate-500">
                      <th className="p-3">Project Code & Name</th>
                      <th className="p-3">Type</th>
                      <th className="p-3">Keys</th>
                      <th className="p-3">Approved Budget</th>
                      <th className="p-3">Contractor</th>
                      <th className="p-3">Target Opening</th>
                      <th className="p-3">Current Stage</th>
                      <th className="p-3 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                    <tr className="hover:bg-slate-50 dark:hover:bg-slate-800/40">
                      <td className="p-3 font-semibold text-slate-900 dark:text-white">
                        Project Horizon (HORIZON_MIA_DEV)
                      </td>
                      <td className="p-3"><Badge variant="outline" className="text-blue-500">Major Renovation</Badge></td>
                      <td className="p-3">120</td>
                      <td className="p-3 font-medium">$14.50M</td>
                      <td className="p-3">Coastal Atlantic Construction</td>
                      <td className="p-3 font-mono">2027-05-01</td>
                      <td className="p-3">
                        <Badge className="bg-emerald-600 text-white">Opening Approved</Badge>
                      </td>
                      <td className="p-3 text-right">
                        <Button size="sm" variant="ghost" className="h-7 text-xs">
                          Open Controls <ArrowUpRight className="w-3 h-3 ml-1" />
                        </Button>
                      </td>
                    </tr>
                    <tr className="hover:bg-slate-50 dark:hover:bg-slate-800/40">
                      <td className="p-3 font-semibold text-slate-900 dark:text-white">
                        Beacon Wharf Hotel (BEACON_BOS_DEV)
                      </td>
                      <td className="p-3"><Badge variant="outline" className="text-purple-500">New Build</Badge></td>
                      <td className="p-3">185</td>
                      <td className="p-3 font-medium">$24.00M</td>
                      <td className="p-3">New England Builders Inc</td>
                      <td className="p-3 font-mono">2027-11-15</td>
                      <td className="p-3">
                        <Badge variant="outline" className="text-amber-500 border-amber-500/40">Construction Active</Badge>
                      </td>
                      <td className="p-3 text-right">
                        <Button size="sm" variant="ghost" className="h-7 text-xs">
                          Open Controls <ArrowUpRight className="w-3 h-3 ml-1" />
                        </Button>
                      </td>
                    </tr>
                    <tr className="hover:bg-slate-50 dark:hover:bg-slate-800/40">
                      <td className="p-3 font-semibold text-slate-900 dark:text-white">
                        Solarium Desert Suites (SOL_PHX_DEV)
                      </td>
                      <td className="p-3"><Badge variant="outline" className="text-emerald-500">Conversion</Badge></td>
                      <td className="p-3">95</td>
                      <td className="p-3 font-medium">$9.70M</td>
                      <td className="p-3">Southwest General Contractors</td>
                      <td className="p-3 font-mono">2027-08-30</td>
                      <td className="p-3">
                        <Badge variant="outline">Procurement</Badge>
                      </td>
                      <td className="p-3 text-right">
                        <Button size="sm" variant="ghost" className="h-7 text-xs">
                          Open Controls <ArrowUpRight className="w-3 h-3 ml-1" />
                        </Button>
                      </td>
                    </tr>
                  </tbody>
                </table>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="horizon" className="space-y-4 mt-4">
          <Card className="border-slate-200 dark:border-slate-800">
            <CardHeader>
              <div className="flex justify-between items-start">
                <div>
                  <div className="flex items-center gap-2">
                    <CardTitle className="text-base">Project Horizon — 120-Key Hotel Development</CardTitle>
                    <Badge className="bg-emerald-600 text-white">Opening Gates Verified · 120/120 Rooms Accepted</Badge>
                  </div>
                  <CardDescription className="text-xs">
                    Linked to Phase 21 Approved Investment Deal: <code>deal_project_horizon_001</code>
                  </CardDescription>
                </div>
                <div className="text-right">
                  <div className="text-lg font-bold text-slate-900 dark:text-white">$14,500,000</div>
                  <div className="text-xs text-slate-500">Control Budget ($120.8k / key)</div>
                </div>
              </div>
            </CardHeader>
            <CardContent className="space-y-4 text-xs">
              <div className="grid grid-cols-2 md:grid-cols-4 gap-3 bg-slate-50 dark:bg-slate-800/50 p-4 rounded-lg">
                <div>
                  <span className="text-slate-500 block">General Contractor</span>
                  <span className="font-semibold text-slate-900 dark:text-white">Coastal Atlantic Construction</span>
                </div>
                <div>
                  <span className="text-slate-500 block">Contract Form & Value</span>
                  <span className="font-semibold text-blue-600">FIDIC Silver ($12.98M)</span>
                </div>
                <div>
                  <span className="text-slate-500 block">Total Float Available</span>
                  <span className="font-semibold text-emerald-600">14 Days Corridor</span>
                </div>
                <div>
                  <span className="text-slate-500 block">Statutory Occupancy</span>
                  <span className="font-semibold text-purple-600">Certificate of Occupancy #8812</span>
                </div>
              </div>

              <div className="p-3 border border-slate-200 dark:border-slate-800 rounded bg-white dark:bg-slate-900 flex justify-between items-center">
                <div className="flex items-center gap-3">
                  <Sparkles className="w-5 h-5 text-amber-500" />
                  <div>
                    <span className="font-semibold block text-slate-900 dark:text-white">
                      Development AI Council Advisory Assessment
                    </span>
                    <span className="text-slate-500">
                      Consensus: All 12 opening readiness gates verified · Zero open critical defects · Ready for Phase 16 Onboarding
                    </span>
                  </div>
                </div>
                <Button size="sm" variant="outline" className="text-xs">
                  View Council Memos
                </Button>
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}
