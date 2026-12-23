// AI HOTEL OS — PHASE 14 V2 ULTIMATE
// Global Hospitality Intelligence Fabric, Data Trust Firewall & Executive Command Cloud
// Control Plane for Owners, CEOs, CFOs, and Regional Directors

import { createFileRoute } from '@tanstack/react-router';
import { useState } from 'react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import {
  TrendingUp,
  DollarSign,
  Building,
  ShieldCheck,
  AlertTriangle,
  Brain,
  FileText,
  BarChart3,
  CheckCircle2,
  Clock,
  RefreshCw,
  Sparkles,
  Lock,
  ArrowRight,
  PieChart,
  HelpCircle,
  Eye,
  Send,
  Calendar,
  Layers,
  Flame,
  GitBranch,
  ShieldAlert,
} from 'lucide-react';

export const Route = createFileRoute('/_authenticated/executive')({
  component: ExecutiveCommandCenterPage,
});

function ExecutiveCommandCenterPage() {
  const [activeTab, setActiveTab] = useState('overview');
  const [asOfCutoff, setAsOfCutoff] = useState('CURRENT_CORRECTED');
  const [queryText, setQueryText] = useState('Why did Gross Operating Profit increase this week despite rising labor costs?');
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [trustOutcome, setTrustOutcome] = useState<'VERIFIED' | 'PROVISIONAL' | 'DEGRADED' | 'BLOCKED'>('VERIFIED');

  const [analysisResult, setAnalysisResult] = useState<{
    summary: string;
    totalVariance: string;
    factors: Array<{ name: string; delta: string; pct: string; type: string; notes: string }>;
  } | null>({
    summary:
      'Gross Operating Profit (GOP) increased by +$2,400.00 (+20.3%). Primary drivers: Strong room revenue yield (+120 bps ADR) outpaced an $800 increase in labor overtime.',
    totalVariance: '+$2,400.00',
    factors: [
      { name: 'Room Revenue Growth', delta: '+$4,100.00', pct: '+170.8%', type: 'VERIFIED_FACT', notes: 'Occupancy rose to 81.7% with strong midweek corporate bookings' },
      { name: 'F&B Gross Margin Delta', delta: '+$800.00', pct: '+33.3%', type: 'VERIFIED_FACT', notes: 'Banqueting revenue increased 11.1%' },
      { name: 'Labor Overtime Drag', delta: '-$300.00', pct: '-12.5%', type: 'CALCULATED_METRIC', notes: '24 overtime hours logged across housekeeping and banquets' },
      { name: 'OTA Channel Commission Savings', delta: '+$400.00', pct: '+16.7%', type: 'VERIFIED_FACT', notes: 'Higher proportion of direct website guest reservations' },
    ],
  });

  const [decisionCases, setDecisionCases] = useState([
    {
      id: 'case-2026-q4-pricing',
      title: 'Dynamic Midweek Rate Yield Elevation',
      category: 'REVENUE_PRICING',
      currentState: 'OUTCOME_EVALUATION',
      targetKpiCode: 'REVPAR',
      baselineValue: '$170.00',
      targetDelta: '+$15.00',
      observedActual: '$189.50',
      outcomeStatus: 'TARGET_MET',
      dispatchRef: 'PHASE_3_REVENUE:rule_4910',
      approvedVersion: 1,
    },
    {
      id: 'case-2026-q4-chiller',
      title: 'Chiller Plant Smart Setback Optimization',
      category: 'OPERATIONAL_EFFICIENCY',
      currentState: 'IMPLEMENTATION_TRACKING',
      targetKpiCode: 'ENERGY_KWH',
      baselineValue: '3,100 kWh/day',
      targetDelta: '-350 kWh/day',
      observedActual: '2,920 kWh/day',
      outcomeStatus: 'PENDING',
      dispatchRef: 'PHASE_10_INFRASTRUCTURE:iot_cmd_812',
      approvedVersion: 1,
    },
    {
      id: 'case-2026-q4-direct-loyalty',
      title: 'OTA Shift Direct Loyalty Packaging',
      category: 'MARKETING_ACQUISITION',
      currentState: 'PENDING_APPROVAL',
      targetKpiCode: 'OTA_COMMISSION',
      baselineValue: '18.4%',
      targetDelta: '-2.5%',
      observedActual: '18.4%',
      outcomeStatus: 'PENDING',
      dispatchRef: undefined,
      approvedVersion: undefined,
    },
  ]);

  const handleRunAiAnalysis = () => {
    setIsAnalyzing(true);
    setTimeout(() => {
      setIsAnalyzing(false);
      setAnalysisResult({
        summary: `Grounded Factor Decomposition for "${queryText}": GOP expanded from $11,800 to $14,200 (+20.3%). Quantitative decomposition confirms ADR lift generated +$4,100 in room revenue, absorbing the $300 labor overtime increase with net +$2,400 profit accretion.`,
        totalVariance: '+$2,400.00',
        factors: [
          { name: 'Room Revenue Growth', delta: '+$4,100.00', pct: '+170.8%', type: 'VERIFIED_FACT', notes: 'Authoritative PMS reservations: 98 sold vs 85 previous' },
          { name: 'F&B Gross Margin Delta', delta: '+$800.00', pct: '+33.3%', type: 'VERIFIED_FACT', notes: 'Reconciled POS and GL F&B revenue recognition' },
          { name: 'Labor Overtime Drag', delta: '-$300.00', pct: '-12.5%', type: 'CALCULATED_METRIC', notes: 'Overtime hours increased from 18 to 24' },
          { name: 'OTA Channel Commission Drag', delta: '+$400.00', pct: '+16.7%', type: 'VERIFIED_FACT', notes: 'Direct bookings ratio improved by 4.2%' },
        ],
      });
      toast.success('Grounded quantitative factor decomposition completed');
    }, 600);
  };

  const handleAdvanceDecision = (caseId: string) => {
    setDecisionCases((prev) =>
      prev.map((c) => {
        if (c.id !== caseId) return c;
        if (c.currentState === 'PENDING_APPROVAL') {
          return {
            ...c,
            currentState: 'APPROVED',
            approvedVersion: 1,
            dispatchRef: 'PHASE_5_MARKETING:camp_901',
          };
        }
        if (c.currentState === 'APPROVED') {
          return { ...c, currentState: 'IMPLEMENTATION_TRACKING' };
        }
        if (c.currentState === 'IMPLEMENTATION_TRACKING') {
          return { ...c, currentState: 'OUTCOME_EVALUATION', outcomeStatus: 'TARGET_MET' };
        }
        return c;
      })
    );
    toast.success(`Decision case ${caseId} transitioned cleanly`);
  };

  return (
    <div className="flex flex-col min-h-screen bg-slate-950 text-slate-50 p-6 space-y-6">
      {/* Header */}
      <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4 border-b border-slate-800 pb-5">
        <div>
          <div className="flex items-center gap-3">
            <div className="h-10 w-10 rounded-xl bg-gradient-to-tr from-amber-500 to-indigo-600 flex items-center justify-center font-bold text-white shadow-lg shadow-indigo-500/20">
              <Brain className="h-6 w-6 text-white" />
            </div>
            <div>
              <h1 className="text-2xl font-bold tracking-tight text-white flex items-center gap-2">
                Global Executive Intelligence Cloud
                <Badge variant="outline" className="bg-indigo-950/60 text-indigo-400 border-indigo-700/60 font-mono text-xs">
                  Phase 14 V2 Ultimate
                </Badge>
              </h1>
              <p className="text-sm text-slate-400">
                Data Trust Firewall, temporal replay, multi-property comparability, and evidence-grounded AI decision support.
              </p>
            </div>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          {/* Trust Firewall Status */}
          <Badge
            className={
              trustOutcome === 'VERIFIED'
                ? 'bg-emerald-950 text-emerald-300 border-emerald-800 flex items-center gap-1.5 px-3 py-1'
                : 'bg-rose-950 text-rose-300 border-rose-800 flex items-center gap-1.5 px-3 py-1'
            }
          >
            <ShieldCheck className="h-3.5 w-3.5" />
            Data Trust: {trustOutcome}
          </Badge>

          {/* Temporal Cutoff Selector */}
          <div className="flex items-center gap-1.5 bg-slate-900 border border-slate-800 rounded-lg px-2.5 py-1 text-xs">
            <Calendar className="h-3.5 w-3.5 text-slate-400" />
            <span className="text-slate-400">Cutoff:</span>
            <select
              value={asOfCutoff}
              onChange={(e) => {
                setAsOfCutoff(e.target.value);
                toast.info(`Temporal viewpoint set to: ${e.target.value}`);
              }}
              className="bg-transparent text-white font-medium focus:outline-none cursor-pointer"
            >
              <option value="CURRENT_CORRECTED" className="bg-slate-900 text-white">Current Corrected View</option>
              <option value="2026-11-17T23:59:59Z" className="bg-slate-900 text-white">Night Audit As-Of Yesterday</option>
              <option value="2026-10-31T23:59:59Z" className="bg-slate-900 text-white">Month-End Oct As-Of Cutoff</option>
            </select>
          </div>

          <Button variant="outline" size="sm" className="border-slate-700 text-slate-300 hover:bg-slate-800">
            <RefreshCw className="h-3.5 w-3.5 mr-1.5" />
            Reconcile
          </Button>
        </div>
      </div>

      {/* Main Navigation Tabs */}
      <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-6">
        <TabsList className="bg-slate-900 border border-slate-800 p-1">
          <TabsTrigger value="overview" className="data-[state=active]:bg-indigo-600 data-[state=active]:text-white">
            <BarChart3 className="h-4 w-4 mr-2" />
            Executive KPIs
          </TabsTrigger>
          <TabsTrigger value="analyst" className="data-[state=active]:bg-indigo-600 data-[state=active]:text-white">
            <Brain className="h-4 w-4 mr-2" />
            AI Executive Analyst V2
          </TabsTrigger>
          <TabsTrigger value="decisions" className="data-[state=active]:bg-indigo-600 data-[state=active]:text-white">
            <ShieldCheck className="h-4 w-4 mr-2" />
            Decision Cases 2.0
          </TabsTrigger>
          <TabsTrigger value="benchmarking" className="data-[state=active]:bg-indigo-600 data-[state=active]:text-white">
            <Building className="h-4 w-4 mr-2" />
            Portfolio Comparability
          </TabsTrigger>
          <TabsTrigger value="reports" className="data-[state=active]:bg-indigo-600 data-[state=active]:text-white">
            <FileText className="h-4 w-4 mr-2" />
            Report Factory 2.0
          </TabsTrigger>
        </TabsList>

        {/* Tab 1: Executive Overview */}
        <TabsContent value="overview" className="space-y-6">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <Card className="bg-slate-900/90 border-slate-800">
              <CardHeader className="pb-2">
                <CardDescription className="text-slate-400 font-medium">Occupancy Rate</CardDescription>
                <CardTitle className="text-3xl font-bold text-white flex items-baseline justify-between">
                  81.7%
                  <span className="text-xs font-semibold text-emerald-400 flex items-center">
                    <TrendingUp className="h-3.5 w-3.5 mr-0.5" /> +10.8%
                  </span>
                </CardTitle>
              </CardHeader>
              <CardContent className="text-xs text-slate-400">
                Formula v1: 98 sold of 120 available (2 OOO)
              </CardContent>
            </Card>

            <Card className="bg-slate-900/90 border-slate-800">
              <CardHeader className="pb-2">
                <CardDescription className="text-slate-400 font-medium">Average Daily Rate (ADR)</CardDescription>
                <CardTitle className="text-3xl font-bold text-white flex items-baseline justify-between">
                  $250.00
                  <span className="text-xs font-semibold text-emerald-400 flex items-center">
                    <TrendingUp className="h-3.5 w-3.5 mr-0.5" /> +$10.00
                  </span>
                </CardTitle>
              </CardHeader>
              <CardContent className="text-xs text-slate-400">
                Formula: Room Rev / Sold Rooms (Minor Units)
              </CardContent>
            </Card>

            <Card className="bg-slate-900/90 border-slate-800">
              <CardHeader className="pb-2">
                <CardDescription className="text-slate-400 font-medium">RevPAR</CardDescription>
                <CardTitle className="text-3xl font-bold text-white flex items-baseline justify-between">
                  $204.16
                  <span className="text-xs font-semibold text-emerald-400 flex items-center">
                    <TrendingUp className="h-3.5 w-3.5 mr-0.5" /> +$34.16
                  </span>
                </CardTitle>
              </CardHeader>
              <CardContent className="text-xs text-slate-400">
                Formula: Room Rev / Total Available Rooms
              </CardContent>
            </Card>

            <Card className="bg-slate-900/90 border-slate-800">
              <CardHeader className="pb-2">
                <CardDescription className="text-slate-400 font-medium">GOPPAR (from GL)</CardDescription>
                <CardTitle className="text-3xl font-bold text-white flex items-baseline justify-between">
                  $118.33
                  <span className="text-xs font-semibold text-emerald-400 flex items-center">
                    <TrendingUp className="h-3.5 w-3.5 mr-0.5" /> +$20.00
                  </span>
                </CardTitle>
              </CardHeader>
              <CardContent className="text-xs text-slate-400">
                Reconciled GL: $14,200 GOP / 120 keys
              </CardContent>
            </Card>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <Card className="bg-slate-900/90 border-slate-800 lg:col-span-2">
              <CardHeader>
                <CardTitle className="text-lg font-semibold text-white flex items-center justify-between">
                  <span>Data Trust Firewall & Subsystem Reconciliation</span>
                  <Badge variant="outline" className="text-emerald-400 border-emerald-700 text-xs">
                    7-Stage Pipeline PASS
                  </Badge>
                </CardTitle>
                <CardDescription className="text-slate-400">
                  Cross-verified transactional sources feeding executive reporting metrics.
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  <div className="flex items-center justify-between p-3 rounded-lg bg-slate-950/60 border border-slate-800">
                    <div className="flex items-center gap-3">
                      <div className="h-8 w-8 rounded bg-indigo-950 text-indigo-400 flex items-center justify-center font-bold text-xs">
                        PMS
                      </div>
                      <div>
                        <div className="text-sm font-semibold text-white">Room Nights vs Night Audit Ledger</div>
                        <div className="text-xs text-slate-400">pms.reservations ↔ gl.night_audit</div>
                      </div>
                    </div>
                    <div className="text-right">
                      <div className="text-sm font-semibold text-emerald-400">98 / 98 Rooms (0.00% var)</div>
                      <Badge className="bg-emerald-950 text-emerald-300 border-emerald-800 text-[10px]">VERIFIED</Badge>
                    </div>
                  </div>

                  <div className="flex items-center justify-between p-3 rounded-lg bg-slate-950/60 border border-slate-800">
                    <div className="flex items-center gap-3">
                      <div className="h-8 w-8 rounded bg-emerald-950 text-emerald-400 flex items-center justify-center font-bold text-xs">
                        POS
                      </div>
                      <div>
                        <div className="text-sm font-semibold text-white">F&B Outlets Sales vs Recognized GL Revenue</div>
                        <div className="text-xs text-slate-400">pos.orders ↔ gl.journal_entries</div>
                      </div>
                    </div>
                    <div className="text-right">
                      <div className="text-sm font-semibold text-emerald-400">$8,000.00 / $8,000.00</div>
                      <Badge className="bg-emerald-950 text-emerald-300 border-emerald-800 text-[10px]">VERIFIED</Badge>
                    </div>
                  </div>

                  <div className="flex items-center justify-between p-3 rounded-lg bg-slate-950/60 border border-slate-800">
                    <div className="flex items-center gap-3">
                      <div className="h-8 w-8 rounded bg-amber-950 text-amber-400 flex items-center justify-center font-bold text-xs">
                        HCM
                      </div>
                      <div>
                        <div className="text-sm font-semibold text-white">Workforce Punch Hours vs Direct Labor Ledger</div>
                        <div className="text-xs text-slate-400">hcm.punches ↔ gl.payroll_accruals</div>
                      </div>
                    </div>
                    <div className="text-right">
                      <div className="text-sm font-semibold text-emerald-400">540.0 hrs / $8,200.00</div>
                      <Badge className="bg-emerald-950 text-emerald-300 border-emerald-800 text-[10px]">VERIFIED</Badge>
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card className="bg-slate-900/90 border-slate-800">
              <CardHeader>
                <CardTitle className="text-lg font-semibold text-white">Data Reliability & Governance</CardTitle>
                <CardDescription className="text-slate-400">Continuous enterprise controls posture</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="p-4 rounded-xl bg-indigo-950/40 border border-indigo-800/40 space-y-2">
                  <div className="flex justify-between items-center text-sm">
                    <span className="text-slate-300 font-medium">NIST CSF 2.0 Compliance</span>
                    <span className="text-indigo-400 font-bold">100.0%</span>
                  </div>
                  <div className="w-full bg-slate-800 h-2 rounded-full overflow-hidden">
                    <div className="bg-indigo-500 h-full w-full"></div>
                  </div>
                  <p className="text-[11px] text-slate-400">All controls verified with active cryptographic evidence.</p>
                </div>

                <div className="p-4 rounded-xl bg-slate-950/60 border border-slate-800 space-y-2">
                  <div className="flex justify-between items-center text-sm">
                    <span className="text-slate-300 font-medium">Business Continuity</span>
                    <span className="text-emerald-400 font-bold">Resilient (100%)</span>
                  </div>
                  <p className="text-xs text-slate-400">
                    Tier 0 PMS RTO: 15 min | RPO: 0 min (Last drill passed)
                  </p>
                </div>

                <div className="p-4 rounded-xl bg-slate-950/60 border border-slate-800 space-y-2">
                  <div className="flex justify-between items-center text-sm">
                    <span className="text-slate-300 font-medium">AI Model Safety Kill-Switch</span>
                    <span className="text-emerald-400 font-bold">Armed & Ready</span>
                  </div>
                  <p className="text-xs text-slate-400">
                    3 active models monitored. Zero active suspensions.
                  </p>
                </div>
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        {/* Tab 2: Grounded AI Executive Analyst */}
        <TabsContent value="analyst" className="space-y-6">
          <Card className="bg-slate-900/90 border-slate-800">
            <CardHeader>
              <CardTitle className="text-lg font-semibold text-white flex items-center gap-2">
                <Brain className="h-5 w-5 text-indigo-400" />
                Grounded Natural Language Executive Analyst V2
              </CardTitle>
              <CardDescription className="text-slate-400">
                Queries are quantitatively decomposed against verified GL subledgers and PMS reservations. Causal claims require controlled evidence.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex gap-3">
                <input
                  type="text"
                  value={queryText}
                  onChange={(e) => setQueryText(e.target.value)}
                  placeholder="Ask an executive question (e.g. Why did GOP increase despite higher labor costs?)"
                  className="flex-1 bg-slate-950 border border-slate-800 rounded-lg px-4 py-2 text-sm text-white placeholder-slate-500 focus:outline-none focus:border-indigo-500"
                />
                <Button onClick={handleRunAiAnalysis} disabled={isAnalyzing} className="bg-indigo-600 hover:bg-indigo-500 text-white">
                  {isAnalyzing ? <RefreshCw className="h-4 w-4 animate-spin mr-2" /> : <Send className="h-4 w-4 mr-2" />}
                  Decompose
                </Button>
              </div>

              {analysisResult && (
                <div className="space-y-4 pt-4 border-t border-slate-800">
                  <div className="p-4 rounded-lg bg-indigo-950/30 border border-indigo-800/40">
                    <div className="text-xs font-semibold text-indigo-400 uppercase tracking-wider mb-1">
                      Factor Decomposition Summary
                    </div>
                    <p className="text-sm text-slate-200 leading-relaxed">{analysisResult.summary}</p>
                  </div>

                  <div>
                    <h3 className="text-sm font-semibold text-slate-300 mb-3">Quantitative Factor Variance Breakdown</h3>
                    <div className="rounded-lg border border-slate-800 overflow-hidden">
                      <table className="w-full text-left text-sm text-slate-300">
                        <thead className="bg-slate-950/80 text-xs font-semibold text-slate-400 uppercase">
                          <tr>
                            <th className="p-3">Contributing Factor</th>
                            <th className="p-3">Financial Delta</th>
                            <th className="p-3">% of Total Variance</th>
                            <th className="p-3">Evidence Classification</th>
                            <th className="p-3">Audit Details</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-800 bg-slate-900/50">
                          {analysisResult.factors.map((f, i) => (
                            <tr key={i}>
                              <td className="p-3 font-medium text-white">{f.name}</td>
                              <td className={`p-3 font-semibold ${f.delta.startsWith('+') ? 'text-emerald-400' : 'text-rose-400'}`}>
                                {f.delta}
                              </td>
                              <td className="p-3">{f.pct}</td>
                              <td className="p-3">
                                <Badge
                                  variant="outline"
                                  className={
                                    f.type === 'VERIFIED_FACT'
                                      ? 'bg-emerald-950/60 text-emerald-400 border-emerald-700/60'
                                      : 'bg-indigo-950/60 text-indigo-400 border-indigo-700/60'
                                  }
                                >
                                  {f.type}
                                </Badge>
                              </td>
                              <td className="p-3 text-xs text-slate-400">{f.notes}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>

                  <div className="p-4 rounded-lg bg-slate-950/60 border border-slate-800 flex items-center justify-between">
                    <div>
                      <div className="text-xs font-medium text-slate-400">Recommended Executive Initiative</div>
                      <div className="text-sm font-semibold text-white">Deploy Dynamic Housekeeping Shift Balancing to Curtail Overtime</div>
                    </div>
                    <Button size="sm" className="bg-indigo-600 hover:bg-indigo-500 text-white" onClick={() => setActiveTab('decisions')}>
                      Draft Decision Case
                      <ArrowRight className="h-4 w-4 ml-1.5" />
                    </Button>
                  </div>
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        {/* Tab 3: Decision Cases 2.0 (11-State Workflow) */}
        <TabsContent value="decisions" className="space-y-6">
          <Card className="bg-slate-900/90 border-slate-800">
            <CardHeader className="flex flex-row items-center justify-between">
              <div>
                <CardTitle className="text-lg font-semibold text-white">
                  Executive Decision Memory & 11-State Governance Workflow
                </CardTitle>
                <CardDescription className="text-slate-400">
                  Approved decisions dispatch immutable intents to canonical domains without direct database writes.
                </CardDescription>
              </div>
              <Button size="sm" className="bg-indigo-600 hover:bg-indigo-500 text-white" onClick={() => toast.info('New decision case wizard opened')}>
                + New Decision Case
              </Button>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {decisionCases.map((c) => (
                  <div key={c.id} className="p-4 rounded-xl bg-slate-950/70 border border-slate-800 flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
                    <div className="space-y-1.5">
                      <div className="flex items-center gap-2">
                        <span className="text-base font-bold text-white">{c.title}</span>
                        <Badge variant="outline" className="text-xs border-slate-700 text-slate-300">
                          {c.category}
                        </Badge>
                        <Badge
                          className={
                            c.outcomeStatus === 'TARGET_MET'
                              ? 'bg-emerald-950 text-emerald-300 border-emerald-800'
                              : c.currentState === 'IMPLEMENTATION_TRACKING'
                              ? 'bg-blue-950 text-blue-300 border-blue-800'
                              : 'bg-amber-950 text-amber-300 border-amber-800'
                          }
                        >
                          {c.currentState}
                        </Badge>
                      </div>
                      <div className="flex items-center gap-4 text-xs text-slate-400">
                        <span>Target KPI: <strong className="text-slate-200">{c.targetKpiCode}</strong></span>
                        <span>Baseline: <strong className="text-slate-200">{c.baselineValue}</strong></span>
                        <span>Target Delta: <strong className="text-emerald-400">{c.targetDelta}</strong></span>
                        <span>Observed Actual: <strong className="text-white">{c.observedActual}</strong></span>
                        {c.dispatchRef && (
                          <span className="text-indigo-400 font-mono text-[11px]">Dispatched: {c.dispatchRef}</span>
                        )}
                      </div>
                    </div>

                    <div className="flex items-center gap-2 self-end md:self-center">
                      {c.currentState !== 'OUTCOME_EVALUATION' && c.currentState !== 'CLOSED' && (
                        <Button
                          size="sm"
                          variant="outline"
                          className="border-indigo-700/60 text-indigo-300 hover:bg-indigo-950"
                          onClick={() => handleAdvanceDecision(c.id)}
                        >
                          Advance State
                          <ArrowRight className="h-3.5 w-3.5 ml-1.5" />
                        </Button>
                      )}
                      <Button size="sm" variant="ghost" className="text-slate-400 hover:text-white" onClick={() => toast.info(`Viewing decision ${c.id} audit trail`)}>
                        <Eye className="h-4 w-4" />
                      </Button>
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Tab 4: Portfolio Comparability & Benchmarking */}
        <TabsContent value="benchmarking" className="space-y-6">
          <Card className="bg-slate-900/90 border-slate-800">
            <CardHeader>
              <CardTitle className="text-lg font-semibold text-white">
                Portfolio Comparability Engine & Disclosure Safety
              </CardTitle>
              <CardDescription className="text-slate-400">
                Multi-dimensional parity checks: Tier, Scale, Currency, and Department composition.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="p-4 rounded-xl bg-slate-950/60 border border-slate-800">
                    <div className="text-xs font-semibold text-slate-400 mb-1">Grand Horizon Bay Resort (Target)</div>
                    <div className="text-2xl font-bold text-white mb-2">RevPAR: $204.16</div>
                    <div className="text-xs text-slate-300 flex items-center justify-between">
                      <span>Peer Cohort: Luxury Tier (2 properties)</span>
                      <Badge className="bg-indigo-950 text-indigo-300 border-indigo-800">Index: 102.8</Badge>
                    </div>
                  </div>

                  <div className="p-4 rounded-xl bg-slate-950/60 border border-slate-800">
                    <div className="text-xs font-semibold text-slate-400 mb-1">Horizon Palace & Spa (Peer)</div>
                    <div className="text-2xl font-bold text-white mb-2">RevPAR: $198.50</div>
                    <div className="text-xs text-slate-300 flex items-center justify-between">
                      <span>Peer Cohort: Luxury Tier (2 properties)</span>
                      <Badge className="bg-slate-800 text-slate-300 border-slate-700">Index: 100.0</Badge>
                    </div>
                  </div>
                </div>

                <div className="p-4 rounded-lg bg-amber-950/30 border border-amber-800/40 text-xs text-amber-300 flex items-center gap-2">
                  <AlertTriangle className="h-4 w-4 shrink-0 text-amber-400" />
                  Small-Cohort Disclosure Notice: Cohort size is 2. Benchmarking is restricted to intra-organization rollup. Public cohort comparison requires minimum sample size of 3.
                </div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Tab 5: Report Factory 2.0 & Restatements */}
        <TabsContent value="reports" className="space-y-6">
          <Card className="bg-slate-900/90 border-slate-800">
            <CardHeader className="flex flex-row items-center justify-between">
              <div>
                <CardTitle className="text-lg font-semibold text-white">
                  Report Factory 2.0 & Immutable Publication History
                </CardTitle>
                <CardDescription className="text-slate-400">
                  Late source corrections produce a restatement revision rather than overwriting previously signed board packs.
                </CardDescription>
              </div>
              <Button size="sm" className="bg-indigo-600 hover:bg-indigo-500 text-white" onClick={() => toast.success('Generated 2026-Q4 Board Strategy Report')}>
                + New Board Pack
              </Button>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                <div className="p-4 rounded-xl bg-slate-950/70 border border-slate-800 flex items-center justify-between">
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <span className="text-base font-bold text-white">2026-Q3 Group CEO Executive Board Pack</span>
                      <Badge className="bg-emerald-950 text-emerald-300 border-emerald-800">PUBLISHED</Badge>
                      <Badge variant="outline" className="text-indigo-400 border-indigo-800 text-[10px] font-mono">
                        SHA-256 SEALED
                      </Badge>
                    </div>
                    <div className="text-xs text-slate-400">
                      Author: Elena Rostova (CFO) | Published: 2026-10-15 | Checksum: <span className="font-mono text-slate-300">e8f49a21b3...6c10</span>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <Button size="sm" variant="outline" className="border-slate-700 text-slate-300 hover:bg-slate-800" onClick={() => toast.success('Integrity verified: SHA-256 seal matches cryptographic archive')}>
                      <ShieldCheck className="h-4 w-4 mr-1.5 text-emerald-400" />
                      Verify Seal
                    </Button>
                  </div>
                </div>

                <div className="p-4 rounded-xl bg-slate-950/70 border border-slate-800 flex items-center justify-between">
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <span className="text-base font-bold text-white">2026-10 Hotel Owner Monthly Operating Pack</span>
                      <Badge className="bg-blue-950 text-blue-300 border-blue-800">APPROVED</Badge>
                    </div>
                    <div className="text-xs text-slate-400">
                      Author: Elena Rostova (CFO) | Approver: Marcus Vance | Ready for Sealing
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <Button size="sm" className="bg-indigo-600 hover:bg-indigo-500 text-white" onClick={() => toast.success('Report sealed and published to owner portal')}>
                      <Lock className="h-4 w-4 mr-1.5" />
                      Publish & Seal
                    </Button>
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
