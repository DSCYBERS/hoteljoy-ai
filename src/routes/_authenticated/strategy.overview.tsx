// AI HOTEL OS — PHASE 21
// Global Hospitality Investment Intelligence & Expansion Command Center
// Strategic Capital Allocation, Deal Pipeline Overview & Indicative Portfolio Value

import { createFileRoute } from '@tanstack/react-router';
import { useState } from 'react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import {
  TrendingUp,
  Building2,
  DollarSign,
  ShieldCheck,
  AlertCircle,
  FileCheck2,
  PieChart,
  ArrowUpRight,
  Briefcase,
  Layers,
  Lock,
  Workflow,
  Sparkles,
} from 'lucide-react';

export const Route = createFileRoute('/_authenticated/strategy/overview')({
  component: StrategyOverviewPage,
});

function StrategyOverviewPage() {
  const [selectedTab, setSelectedTab] = useState('pipeline');

  return (
    <div className="flex flex-col gap-6 p-6 max-w-7xl mx-auto">
      {/* Header Banner */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 bg-slate-900 text-white p-6 rounded-xl border border-slate-800 shadow-sm">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <Badge variant="outline" className="text-amber-400 border-amber-500/40 bg-amber-500/10">
              Phase 21 · Enterprise Investment Cloud
            </Badge>
            <Badge variant="outline" className="text-emerald-400 border-emerald-500/40 bg-emerald-500/10">
              Decision Support Only
            </Badge>
          </div>
          <h1 className="text-2xl font-bold tracking-tight">Global Hospitality Investment Command</h1>
          <p className="text-sm text-slate-400">
            Strategic Capital Allocation, Acquisition Underwriting & Regulated Expansion Portfolio
          </p>
        </div>
        <div className="flex items-center gap-3">
          <Button
            variant="outline"
            className="border-slate-700 bg-slate-800 text-white hover:bg-slate-700 text-xs"
            onClick={() => toast.info('Refreshed portfolio valuations and pipeline metrics')}
          >
            Refresh Pipeline
          </Button>
          <Button
            className="bg-amber-600 hover:bg-amber-500 text-white text-xs font-semibold"
            onClick={() => toast.success('New deal intake form opened in Deal Room')}
          >
            + New Opportunity
          </Button>
        </div>
      </div>

      {/* Mandatory Regulatory Valuation Warning */}
      <div className="flex items-start gap-3 p-4 bg-amber-950/30 border border-amber-600/30 rounded-lg text-amber-200 text-xs leading-relaxed">
        <AlertCircle className="w-5 h-5 text-amber-400 shrink-0 mt-0.5" />
        <div>
          <span className="font-semibold text-amber-300 uppercase tracking-wider block mb-0.5">
            Internal Indicative Valuation Notice (Governance Boundary)
          </span>
          All valuations displayed within this suite represent automated algorithmic estimates
          (INTERNAL_INDICATIVE_VALUATION) designed strictly for executive decision-support and scenario
          planning. They do not constitute certified RICS Red Book or IFRS 13 third-party appraisals.
          Direct wire movements and binding legal commitments require independent verification and board signoff.
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <Card className="bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800">
          <CardHeader className="pb-2">
            <CardDescription className="text-xs uppercase font-semibold text-slate-500">
              Active Pipeline Value
            </CardDescription>
            <CardTitle className="text-2xl font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <DollarSign className="w-6 h-6 text-emerald-500" />
              $128.5M
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-xs text-slate-500 flex items-center gap-1">
              <span className="text-emerald-600 font-medium">+18.4%</span> vs prior quarter (4 live deals)
            </p>
          </CardContent>
        </Card>

        <Card className="bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800">
          <CardHeader className="pb-2">
            <CardDescription className="text-xs uppercase font-semibold text-slate-500">
              Available Discretionary Equity
            </CardDescription>
            <CardTitle className="text-2xl font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <Lock className="w-5 h-5 text-blue-500" />
              $42.0M
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-xs text-slate-500">
              Strictly excludes $14.2M restricted escrow & deposits
            </p>
          </CardContent>
        </Card>

        <Card className="bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800">
          <CardHeader className="pb-2">
            <CardDescription className="text-xs uppercase font-semibold text-slate-500">
              Pipeline Weighted IRR
            </CardDescription>
            <CardTitle className="text-2xl font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <TrendingUp className="w-5 h-5 text-amber-500" />
              18.4%
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-xs text-slate-500">
              +640 bps spread over 12.0% capital hurdle rate
            </p>
          </CardContent>
        </Card>

        <Card className="bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800">
          <CardHeader className="pb-2">
            <CardDescription className="text-xs uppercase font-semibold text-slate-500">
              Due Diligence Clearance
            </CardDescription>
            <CardTitle className="text-2xl font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <ShieldCheck className="w-5 h-5 text-purple-500" />
              100% Clear
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-xs text-slate-500">
              Project Horizon 7/7 workstreams verified
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Main Tabs */}
      <Tabs value={selectedTab} onValueChange={setSelectedTab} className="w-full">
        <TabsList className="grid grid-cols-3 w-full max-w-md">
          <TabsTrigger value="pipeline">Deal Pipeline</TabsTrigger>
          <TabsTrigger value="capital">Capital Pool</TabsTrigger>
          <TabsTrigger value="horizon">Project Horizon Pilot</TabsTrigger>
        </TabsList>

        {/* Pipeline Tab */}
        <TabsContent value="pipeline" className="space-y-4 mt-4">
          <Card className="border-slate-200 dark:border-slate-800">
            <CardHeader>
              <div className="flex justify-between items-center">
                <div>
                  <CardTitle className="text-lg">Active Acquisition & Expansion Pipeline</CardTitle>
                  <CardDescription className="text-xs">
                    Multi-property investment candidates under evaluation
                  </CardDescription>
                </div>
                <Badge variant="secondary">4 Candidate Deals</Badge>
              </div>
            </CardHeader>
            <CardContent>
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs border-collapse">
                  <thead>
                    <tr className="border-b border-slate-200 dark:border-slate-800 text-slate-500">
                      <th className="p-3">Deal Code & Property</th>
                      <th className="p-3">Market</th>
                      <th className="p-3">Keys</th>
                      <th className="p-3">Asset Class</th>
                      <th className="p-3">Purchase Est.</th>
                      <th className="p-3">Leveraged IRR</th>
                      <th className="p-3">Stage</th>
                      <th className="p-3 text-right">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                    <tr className="hover:bg-slate-50 dark:hover:bg-slate-800/50">
                      <td className="p-3 font-semibold text-slate-900 dark:text-white">
                        Project Horizon (Horizon Palms)
                      </td>
                      <td className="p-3">Miami Beach, FL</td>
                      <td className="p-3">150</td>
                      <td className="p-3"><Badge variant="outline" className="text-blue-500">Upscale</Badge></td>
                      <td className="p-3 font-medium">$36.0M</td>
                      <td className="p-3 font-bold text-emerald-600">18.2%</td>
                      <td className="p-3">
                        <Badge className="bg-emerald-600 text-white">Escrow Settled</Badge>
                      </td>
                      <td className="p-3 text-right">
                        <Button size="sm" variant="ghost" className="h-7 text-xs">
                          View Model <ArrowUpRight className="w-3 h-3 ml-1" />
                        </Button>
                      </td>
                    </tr>
                    <tr className="hover:bg-slate-50 dark:hover:bg-slate-800/50">
                      <td className="p-3 font-semibold text-slate-900 dark:text-white">
                        Project Beacon (Harborfront Inn)
                      </td>
                      <td className="p-3">Boston, MA</td>
                      <td className="p-3">185</td>
                      <td className="p-3"><Badge variant="outline" className="text-purple-500">Luxury</Badge></td>
                      <td className="p-3 font-medium">$52.0M</td>
                      <td className="p-3 font-bold text-emerald-600">16.8%</td>
                      <td className="p-3">
                        <Badge variant="outline" className="text-amber-500 border-amber-500/40">Diligence Open</Badge>
                      </td>
                      <td className="p-3 text-right">
                        <Button size="sm" variant="ghost" className="h-7 text-xs">
                          View Model <ArrowUpRight className="w-3 h-3 ml-1" />
                        </Button>
                      </td>
                    </tr>
                    <tr className="hover:bg-slate-50 dark:hover:bg-slate-800/50">
                      <td className="p-3 font-semibold text-slate-900 dark:text-white">
                        Project Solarium (Desert Resort)
                      </td>
                      <td className="p-3">Scottsdale, AZ</td>
                      <td className="p-3">120</td>
                      <td className="p-3"><Badge variant="outline" className="text-blue-500">Upscale</Badge></td>
                      <td className="p-3 font-medium">$24.5M</td>
                      <td className="p-3 font-bold text-amber-600">14.1%</td>
                      <td className="p-3">
                        <Badge variant="outline">LOI Issued</Badge>
                      </td>
                      <td className="p-3 text-right">
                        <Button size="sm" variant="ghost" className="h-7 text-xs">
                          View Model <ArrowUpRight className="w-3 h-3 ml-1" />
                        </Button>
                      </td>
                    </tr>
                    <tr className="hover:bg-slate-50 dark:hover:bg-slate-800/50">
                      <td className="p-3 font-semibold text-slate-900 dark:text-white">
                        Project Alpine (Summit Lodge)
                      </td>
                      <td className="p-3">Vail, CO</td>
                      <td className="p-3">95</td>
                      <td className="p-3"><Badge variant="outline" className="text-purple-500">Luxury</Badge></td>
                      <td className="p-3 font-medium">$16.0M</td>
                      <td className="p-3 font-bold text-red-500">11.4%</td>
                      <td className="p-3">
                        <Badge variant="destructive">Below Hurdle</Badge>
                      </td>
                      <td className="p-3 text-right">
                        <Button size="sm" variant="ghost" className="h-7 text-xs">
                          View Model <ArrowUpRight className="w-3 h-3 ml-1" />
                        </Button>
                      </td>
                    </tr>
                  </tbody>
                </table>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Capital Pool Tab */}
        <TabsContent value="capital" className="space-y-4 mt-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <Card className="border-slate-200 dark:border-slate-800">
              <CardHeader>
                <CardTitle className="text-base flex items-center gap-2">
                  <Lock className="w-4 h-4 text-amber-500" />
                  Balance Sheet Capital vs Restricted Reserves
                </CardTitle>
                <CardDescription className="text-xs">
                  Strict isolation of fiduciary funds from investment equity
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-3 text-xs">
                <div className="flex justify-between py-1.5 border-b border-slate-100 dark:border-slate-800">
                  <span className="text-slate-500">Total Cash & Equivalents:</span>
                  <span className="font-semibold">$56,200,000</span>
                </div>
                <div className="flex justify-between py-1.5 border-b border-slate-100 dark:border-slate-800 text-red-500">
                  <span>(-) Restricted Guest Deposit Escrow:</span>
                  <span className="font-medium">($4,800,000)</span>
                </div>
                <div className="flex justify-between py-1.5 border-b border-slate-100 dark:border-slate-800 text-red-500">
                  <span>(-) Tax & Property Insurance Impounds:</span>
                  <span className="font-medium">($2,400,000)</span>
                </div>
                <div className="flex justify-between py-1.5 border-b border-slate-100 dark:border-slate-800 text-red-500">
                  <span>(-) Debt Service Reserve Account (DSRA):</span>
                  <span className="font-medium">($3,500,000)</span>
                </div>
                <div className="flex justify-between py-1.5 border-b border-slate-100 dark:border-slate-800 text-red-500">
                  <span>(-) Committed FF&E CapEx Replacements:</span>
                  <span className="font-medium">($3,500,000)</span>
                </div>
                <div className="flex justify-between py-1.5 border-b border-slate-100 dark:border-slate-800 text-emerald-600">
                  <span>(+) Committed Dry Powder Equity Fund:</span>
                  <span className="font-medium">+$0</span>
                </div>
                <div className="flex justify-between pt-2 text-sm font-bold text-slate-900 dark:text-white bg-slate-50 dark:bg-slate-800/60 p-2 rounded">
                  <span>Calculated Discretionary Available Equity:</span>
                  <span className="text-emerald-500">$42,000,000</span>
                </div>
              </CardContent>
            </Card>

            <Card className="border-slate-200 dark:border-slate-800">
              <CardHeader>
                <CardTitle className="text-base flex items-center gap-2">
                  <PieChart className="w-4 h-4 text-blue-500" />
                  Capital Allocation Invariants
                </CardTitle>
                <CardDescription className="text-xs">
                  Automated checks enforced prior to committee approvals
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-3 text-xs">
                <div className="p-3 bg-emerald-50 dark:bg-emerald-950/20 border border-emerald-200 dark:border-emerald-800/40 rounded flex items-center gap-2">
                  <FileCheck2 className="w-4 h-4 text-emerald-600" />
                  <span>Uncommitted Debt Lines Excluded: $25M revolving line omitted from equity.</span>
                </div>
                <div className="p-3 bg-emerald-50 dark:bg-emerald-950/20 border border-emerald-200 dark:border-emerald-800/40 rounded flex items-center gap-2">
                  <FileCheck2 className="w-4 h-4 text-emerald-600" />
                  <span>Maximum Market Exposure: &lt; 50% single market concentration enforced.</span>
                </div>
                <div className="p-3 bg-emerald-50 dark:bg-emerald-950/20 border border-emerald-200 dark:border-emerald-800/40 rounded flex items-center gap-2">
                  <FileCheck2 className="w-4 h-4 text-emerald-600" />
                  <span>Hurdle Rate Gate: Minimum 12.0% Leveraged IRR required for capital commitment.</span>
                </div>
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        {/* Project Horizon Pilot Tab */}
        <TabsContent value="horizon" className="space-y-4 mt-4">
          <Card className="border-slate-200 dark:border-slate-800">
            <CardHeader>
              <div className="flex justify-between items-start">
                <div>
                  <div className="flex items-center gap-2">
                    <CardTitle className="text-lg">Project Horizon (Horizon Palms Hotel & Suites)</CardTitle>
                    <Badge className="bg-emerald-600 text-white">Escrow Settled · Phase 16 Handoff</Badge>
                  </div>
                  <CardDescription className="text-xs">
                    150 Keys · Miami Beach, FL · Acquisition & Repositioning Pilot
                  </CardDescription>
                </div>
                <div className="text-right">
                  <div className="text-lg font-bold text-slate-900 dark:text-white">$36,000,000</div>
                  <div className="text-xs text-slate-500">$240,000 / key</div>
                </div>
              </div>
            </CardHeader>
            <CardContent className="space-y-4 text-xs">
              <div className="grid grid-cols-2 md:grid-cols-4 gap-3 bg-slate-50 dark:bg-slate-800/50 p-4 rounded-lg">
                <div>
                  <span className="text-slate-500 block">Underwritten Leveraged IRR</span>
                  <span className="text-base font-bold text-emerald-600">18.2%</span>
                </div>
                <div>
                  <span className="text-slate-500 block">Equity Multiple</span>
                  <span className="text-base font-bold text-slate-900 dark:text-white">2.28x</span>
                </div>
                <div>
                  <span className="text-slate-500 block">Senior Loan (LTV)</span>
                  <span className="text-base font-bold text-blue-600">$25.0M (60.7%)</span>
                </div>
                <div>
                  <span className="text-slate-500 block">Year 1 DSCR</span>
                  <span className="text-base font-bold text-purple-600">2.48x</span>
                </div>
              </div>

              <div className="p-3 border border-slate-200 dark:border-slate-800 rounded bg-white dark:bg-slate-900 flex justify-between items-center">
                <div className="flex items-center gap-3">
                  <Sparkles className="w-5 h-5 text-amber-500" />
                  <div>
                    <span className="font-semibold block text-slate-900 dark:text-white">
                      AI Investment Council Advisory Review
                    </span>
                    <span className="text-slate-500">
                      Consensus: Qualified Greenlight · Red Team: Holding 6-Month DSCR Reserve
                    </span>
                  </div>
                </div>
                <Button size="sm" variant="outline" className="text-xs">
                  Read Council Findings
                </Button>
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}
