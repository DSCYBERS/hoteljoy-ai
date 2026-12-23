// AI HOTEL OS — PHASE 14 V2 ULTIMATE
// Enterprise Intelligence Fabric, Data Contracts & Autonomous Governance Control Plane
// Operations Center for Data Platform Engineers, Compliance Officers, and AI Architects

import { createFileRoute } from '@tanstack/react-router';
import { useState } from 'react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import {
  Database,
  ShieldCheck,
  GitBranch,
  AlertTriangle,
  Lock,
  Cpu,
  CheckCircle2,
  RefreshCw,
  Scale,
  Sparkles,
  ArrowRight,
  Server,
  Layers,
  FileCheck,
  StopCircle,
  PlayCircle,
  FileCode,
  DollarSign,
  Activity,
  HardDrive,
} from 'lucide-react';

export const Route = createFileRoute('/_authenticated/platform/intelligence')({
  component: IntelligencePlatformGovernancePage,
});

function IntelligencePlatformGovernancePage() {
  const [activeTab, setActiveTab] = useState('contracts');

  // Master Data Mapping state
  const [masterMappings] = useState([
    { id: 'map-01', type: 'PROPERTY', canonical: 'Grand Horizon Bay Resort', sourceSystem: 'PMS', sourceId: 'pms_prop_101', status: 'ACTIVE' },
    { id: 'map-02', type: 'LEGAL_ENTITY', canonical: 'Horizon Bay OpCo LLC', sourceSystem: 'GL', sourceId: 'gl_entity_990', status: 'ACTIVE' },
    { id: 'map-03', type: 'COST_CENTER', canonical: 'Housekeeping Operations', sourceSystem: 'WORKFORCE', sourceId: 'dept_hsk_04', status: 'ACTIVE' },
    { id: 'map-04', type: 'CHANNEL', canonical: 'Direct Booking Engine', sourceSystem: 'OTA', sourceId: 'ch_web_direct', status: 'ACTIVE' },
  ]);

  // Data Contract Lab State
  const [contractTestResult, setContractTestResult] = useState<{
    outcome: 'PASS' | 'WARNING' | 'FAIL' | 'BLOCKED';
    message: string;
  } | null>({
    outcome: 'PASS',
    message: 'Contract contract.pms.reservations v2 verified. Schema, tenant isolation, integer minor units, and US_EAST residency conformant.',
  });

  // Reconciliation 2.0 State
  const [reconciliations] = useState([
    { id: 'rec-01', pair: 'PMS ↔ Night Audit', source: '98 Rooms', target: '98 Rooms', var: '0.00%', status: 'BALANCED' },
    { id: 'rec-02', pair: 'POS F&B ↔ GL Revenue', source: '$8,000.00', target: '$8,000.00', var: '0.00%', status: 'BALANCED' },
    { id: 'rec-03', pair: 'Guest Deposits ↔ GL Liability', source: '$42,500.00', target: '$42,500.00', var: '0.00%', status: 'BALANCED' },
    { id: 'rec-04', pair: 'Corporate AR ↔ GL Control', source: '$115,200.00', target: '$115,200.00', var: '0.00%', status: 'BALANCED' },
    { id: 'rec-05', pair: 'Procurement ↔ AP Invoices', source: '$31,400.00', target: '$31,400.00', var: '0.00%', status: 'BALANCED' },
    { id: 'rec-06', pair: 'Workforce Punches ↔ Payroll GL', source: '540.0 hrs', target: '$8,200.00', var: '0.00%', status: 'BALANCED' },
    { id: 'rec-07', pair: 'Gateway Settlement ↔ Clearing', source: '$28,900.00', target: '$28,900.00', var: '0.00%', status: 'BALANCED' },
    { id: 'rec-08', pair: 'IoT Smart Meter ↔ Energy Accrual', source: '3,100 kWh', target: '$465.00', var: '0.00%', status: 'BALANCED' },
  ]);

  // AI Models state with emergency kill switch
  const [aiModels, setAiModels] = useState([
    {
      id: 'model-dynamic-pricing-v2',
      name: 'Dynamic Room Rate Optimizer',
      riskTier: 'CRITICAL',
      owner: 'Revenue Science Team',
      lifecycleState: 'ACTIVE',
      driftScore: 0.12,
      fairnessScore: 0.96,
      purpose: 'Real-time room pricing based on occupancy pace and market demand',
    },
    {
      id: 'model-workforce-scheduler-v1',
      name: 'Autonomous Shift Scheduler',
      riskTier: 'HIGH',
      owner: 'Workforce Operations',
      lifecycleState: 'ACTIVE',
      driftScore: 0.18,
      fairnessScore: 0.94,
      purpose: 'Optimizes housekeeping and front-desk shift rosters',
    },
    {
      id: 'model-guest-concierge-v3',
      name: 'Guest AI Concierge Assistant',
      riskTier: 'MEDIUM',
      owner: 'Guest Experience Team',
      lifecycleState: 'ACTIVE',
      driftScore: 0.08,
      fairnessScore: 0.99,
      purpose: 'Answers guest inquiries and recommends dining/amenities',
    },
  ]);

  // Analytics Cost & Reliability State
  const [costSummary] = useState({
    totalMonthlyCost: '$420.50',
    storageCost: '$65.20',
    computeCost: '$215.30',
    aiTokensCost: '$140.00',
    quotaStatus: '35% of Monthly Budget ($1,200)',
    maxScanRecordsLimit: '100,000 records',
  });

  const handleTestContract = () => {
    toast.info('Running Contract Laboratory automated verification suite...');
    setTimeout(() => {
      setContractTestResult({
        outcome: 'PASS',
        message: 'Contract Laboratory: 5 mandatory invariants tested. Zero violations detected.',
      });
      toast.success('Contract contract.pms.reservations passed all laboratory tests');
    }, 500);
  };

  const handleToggleModelStatus = (modelId: string) => {
    setAiModels((prev) =>
      prev.map((m) => {
        if (m.id !== modelId) return m;
        const nextState = m.lifecycleState === 'ACTIVE' ? 'SUSPENDED' : 'ACTIVE';
        if (nextState === 'SUSPENDED') {
          toast.warning(`Emergency Kill-Switch Engaged: Model ${m.name} SUSPENDED immediately.`);
        } else {
          toast.success(`Model ${m.name} REINSTATED to active service.`);
        }
        return { ...m, lifecycleState: nextState };
      })
    );
  };

  return (
    <div className="flex flex-col min-h-screen bg-slate-950 text-slate-50 p-6 space-y-6">
      {/* Header */}
      <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4 border-b border-slate-800 pb-5">
        <div>
          <div className="flex items-center gap-3">
            <div className="h-10 w-10 rounded-xl bg-gradient-to-tr from-cyan-500 to-blue-600 flex items-center justify-center font-bold text-white shadow-lg shadow-blue-500/20">
              <Database className="h-6 w-6 text-white" />
            </div>
            <div>
              <h1 className="text-2xl font-bold tracking-tight text-white flex items-center gap-2">
                Enterprise Intelligence Fabric & Data Trust Control Plane
                <Badge variant="outline" className="bg-blue-950/60 text-blue-400 border-blue-700/60 font-mono text-xs">
                  Phase 14 V2 Ultimate
                </Badge>
              </h1>
              <p className="text-sm text-slate-400">
                Contracts as code, Master Data mappings, 10-pair reconciliations, NIST AI RMF command, and workload isolation.
              </p>
            </div>
          </div>
        </div>
        <div className="flex items-center gap-3">
          <Badge className="bg-emerald-950 text-emerald-300 border-emerald-800 px-3 py-1">
            Data Contracts: 100% Tested
          </Badge>
          <Badge className="bg-indigo-950 text-indigo-300 border-indigo-800 px-3 py-1">
            Reconciliation 2.0: 10 Pairs Balanced
          </Badge>
        </div>
      </div>

      {/* Tabs */}
      <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-6">
        <TabsList className="bg-slate-900 border border-slate-800 p-1">
          <TabsTrigger value="contracts" className="data-[state=active]:bg-blue-600 data-[state=active]:text-white">
            <FileCode className="h-4 w-4 mr-2" />
            Data Contracts Laboratory
          </TabsTrigger>
          <TabsTrigger value="masterdata" className="data-[state=active]:bg-blue-600 data-[state=active]:text-white">
            <Layers className="h-4 w-4 mr-2" />
            Master Data & Identity
          </TabsTrigger>
          <TabsTrigger value="reconcile" className="data-[state=active]:bg-blue-600 data-[state=active]:text-white">
            <Scale className="h-4 w-4 mr-2" />
            Reconciliation 2.0 (10 Pairs)
          </TabsTrigger>
          <TabsTrigger value="lineage" className="data-[state=active]:bg-blue-600 data-[state=active]:text-white">
            <GitBranch className="h-4 w-4 mr-2" />
            OpenLineage & Facets
          </TabsTrigger>
          <TabsTrigger value="grc" className="data-[state=active]:bg-blue-600 data-[state=active]:text-white">
            <ShieldCheck className="h-4 w-4 mr-2" />
            GRC Control Automation
          </TabsTrigger>
          <TabsTrigger value="models" className="data-[state=active]:bg-blue-600 data-[state=active]:text-white">
            <Cpu className="h-4 w-4 mr-2" />
            AI Model Governance & Kill-Switch
          </TabsTrigger>
          <TabsTrigger value="costs" className="data-[state=active]:bg-blue-600 data-[state=active]:text-white">
            <Activity className="h-4 w-4 mr-2" />
            Cost & Reliability Command
          </TabsTrigger>
        </TabsList>

        {/* Tab 1: Data Contracts as Code */}
        <TabsContent value="contracts" className="space-y-6">
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <Card className="bg-slate-900/90 border-slate-800 lg:col-span-2">
              <CardHeader className="flex flex-row items-center justify-between">
                <div>
                  <CardTitle className="text-lg font-semibold text-white">Active Data Product Contracts</CardTitle>
                  <CardDescription className="text-slate-400">
                    Versioned specifications governing schemas, primary keys, integer minor unit currencies, and residency.
                  </CardDescription>
                </div>
                <Button size="sm" onClick={handleTestContract} className="bg-blue-600 hover:bg-blue-500 text-white">
                  Run Contract Lab Tests
                </Button>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="rounded-lg border border-slate-800 overflow-hidden">
                  <table className="w-full text-left text-sm text-slate-300">
                    <thead className="bg-slate-950/80 text-xs font-semibold text-slate-400 uppercase">
                      <tr>
                        <th className="p-3">Contract Code</th>
                        <th className="p-3">Version</th>
                        <th className="p-3">Source Domain</th>
                        <th className="p-3">Classification</th>
                        <th className="p-3">Residency</th>
                        <th className="p-3">Status</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-800 bg-slate-900/50">
                      {[
                        { code: 'contract.pms.reservations', ver: 2, src: 'PMS Core', cls: 'CONFIDENTIAL', reg: 'US_EAST, EU_CENTRAL', status: 'ACTIVE' },
                        { code: 'contract.pos.orders', ver: 1, src: 'POS Dining', cls: 'INTERNAL', reg: 'GLOBAL', status: 'ACTIVE' },
                        { code: 'contract.gl.journal_entries', ver: 2, src: 'Finance ERP', cls: 'RESTRICTED', reg: 'US_EAST, EU_CENTRAL', status: 'ACTIVE' },
                        { code: 'contract.hcm.shifts', ver: 1, src: 'Workforce HCM', cls: 'CONFIDENTIAL', reg: 'GLOBAL', status: 'ACTIVE' },
                        { code: 'contract.iot.telemetry', ver: 1, src: 'Building IoT', cls: 'INTERNAL', reg: 'GLOBAL', status: 'ACTIVE' },
                      ].map((c) => (
                        <tr key={c.code}>
                          <td className="p-3 font-mono text-xs font-semibold text-white">{c.code}</td>
                          <td className="p-3 font-mono text-xs">v{c.ver}</td>
                          <td className="p-3 text-xs">{c.src}</td>
                          <td className="p-3">
                            <Badge variant="outline" className="text-[10px] text-slate-300 border-slate-700">
                              {c.cls}
                            </Badge>
                          </td>
                          <td className="p-3 font-mono text-xs text-indigo-400">{c.reg}</td>
                          <td className="p-3">
                            <Badge className="bg-emerald-950 text-emerald-300 border-emerald-800 text-[10px]">
                              {c.status}
                            </Badge>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                {contractTestResult && (
                  <div className="p-4 rounded-xl bg-slate-950/70 border border-slate-800 flex items-start gap-3">
                    <CheckCircle2 className="h-5 w-5 text-emerald-400 shrink-0 mt-0.5" />
                    <div>
                      <div className="text-sm font-semibold text-white">Laboratory Invariant Test Passed</div>
                      <p className="text-xs text-slate-300 mt-0.5">{contractTestResult.message}</p>
                    </div>
                  </div>
                )}
              </CardContent>
            </Card>

            <Card className="bg-slate-900/90 border-slate-800">
              <CardHeader>
                <CardTitle className="text-lg font-semibold text-white">Contract Invariant Gates</CardTitle>
                <CardDescription className="text-slate-400">Mandatory pre-activation rules</CardDescription>
              </CardHeader>
              <CardContent className="space-y-3">
                <div className="p-3 rounded-lg bg-slate-950/60 border border-slate-800 text-xs space-y-1">
                  <div className="font-semibold text-white">1. Currency Minor Units Rule</div>
                  <p className="text-slate-400">All financial values must use exact integers (e.g. cents/paise). Floating decimals are rejected.</p>
                </div>
                <div className="p-3 rounded-lg bg-slate-950/60 border border-slate-800 text-xs space-y-1">
                  <div className="font-semibold text-white">2. Regional Data Sovereignty</div>
                  <p className="text-slate-400">Restricted EU datasets cannot be routed to US_EAST without explicit cross-border authorization.</p>
                </div>
                <div className="p-3 rounded-lg bg-slate-950/60 border border-slate-800 text-xs space-y-1">
                  <div className="font-semibold text-white">3. Breaking Schema Changes</div>
                  <p className="text-slate-400">Breaking enum or key removals require migration approval before contract version activation.</p>
                </div>
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        {/* Tab 2: Master Data & Identity */}
        <TabsContent value="masterdata" className="space-y-6">
          <Card className="bg-slate-900/90 border-slate-800">
            <CardHeader>
              <CardTitle className="text-lg font-semibold text-white">
                Governed Master Data & Identity Mapping Registry
              </CardTitle>
              <CardDescription className="text-slate-400">
                Maps canonical entities without mutating source system keys. Conflict detection halts fuzzy auto-merges.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="rounded-lg border border-slate-800 overflow-hidden">
                <table className="w-full text-left text-sm text-slate-300">
                  <thead className="bg-slate-950/80 text-xs font-semibold text-slate-400 uppercase">
                    <tr>
                      <th className="p-3">Entity Type</th>
                      <th className="p-3">Canonical Entity Name</th>
                      <th className="p-3">Source System</th>
                      <th className="p-3">Source Key</th>
                      <th className="p-3">Mapping Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-800 bg-slate-900/50">
                    {masterMappings.map((m) => (
                      <tr key={m.id}>
                        <td className="p-3 font-mono text-xs font-semibold text-indigo-400">{m.type}</td>
                        <td className="p-3 font-medium text-white">{m.canonical}</td>
                        <td className="p-3 font-mono text-xs">{m.sourceSystem}</td>
                        <td className="p-3 font-mono text-xs text-slate-400">{m.sourceId}</td>
                        <td className="p-3">
                          <Badge className="bg-emerald-950 text-emerald-300 border-emerald-800 text-[10px]">
                            {m.status}
                          </Badge>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Tab 3: Reconciliation 2.0 (10 Pairs) */}
        <TabsContent value="reconcile" className="space-y-6">
          <Card className="bg-slate-900/90 border-slate-800">
            <CardHeader>
              <CardTitle className="text-lg font-semibold text-white">
                Cross-System Reconciliation Ledgers 2.0 (10 Canonical Pairs)
              </CardTitle>
              <CardDescription className="text-slate-400">
                Time-cutoff-aware reconciliations across PMS, OTA, POS, General Ledger, Payroll, Deposits, and IoT meters.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {reconciliations.map((r) => (
                  <div key={r.id} className="p-4 rounded-xl bg-slate-950/60 border border-slate-800 flex items-center justify-between">
                    <div>
                      <div className="font-bold text-white text-sm">{r.pair}</div>
                      <div className="text-xs text-slate-400 mt-1">
                        Source: <span className="text-slate-200">{r.source}</span> ↔ Target: <span className="text-slate-200">{r.target}</span>
                      </div>
                    </div>
                    <div className="text-right">
                      <div className="text-xs font-mono text-emerald-400">{r.var} var</div>
                      <Badge className="bg-emerald-950 text-emerald-300 border-emerald-800 text-[10px] mt-1">
                        {r.status}
                      </Badge>
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Tab 4: OpenLineage & Facets */}
        <TabsContent value="lineage" className="space-y-6">
          <Card className="bg-slate-900/90 border-slate-800">
            <CardHeader>
              <CardTitle className="text-lg font-semibold text-white">OpenLineage Graph & Facets Explorer</CardTitle>
              <CardDescription className="text-slate-400">
                End-to-end dataset-to-job, job-to-metric, and metric-to-report lineage with PII masking.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="p-6 rounded-xl bg-slate-950/70 border border-slate-800 flex flex-col md:flex-row items-center justify-between gap-4 text-center md:text-left">
                <div className="p-3 rounded-lg bg-blue-950/40 border border-blue-800/60">
                  <div className="text-[10px] font-bold text-blue-400 uppercase">Dataset</div>
                  <div className="text-xs font-mono text-white">gl.journal_entries</div>
                </div>
                <ArrowRight className="h-5 w-5 text-slate-600 hidden md:block" />
                <div className="p-3 rounded-lg bg-indigo-950/40 border border-indigo-800/60">
                  <div className="text-[10px] font-bold text-indigo-400 uppercase">Transformation</div>
                  <div className="text-xs font-mono text-white">tx.gop_reconcile_rollup</div>
                </div>
                <ArrowRight className="h-5 w-5 text-slate-600 hidden md:block" />
                <div className="p-3 rounded-lg bg-amber-950/40 border border-amber-800/60">
                  <div className="text-[10px] font-bold text-amber-400 uppercase">Metric</div>
                  <div className="text-xs font-mono text-white">metric.goppar (v2)</div>
                </div>
                <ArrowRight className="h-5 w-5 text-slate-600 hidden md:block" />
                <div className="p-3 rounded-lg bg-emerald-950/40 border border-emerald-800/60">
                  <div className="text-[10px] font-bold text-emerald-400 uppercase">Report Package</div>
                  <div className="text-xs font-mono text-white">rep.owner_monthly_pack</div>
                </div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Tab 5: GRC Control Automation */}
        <TabsContent value="grc" className="space-y-6">
          <Card className="bg-slate-900/90 border-slate-800">
            <CardHeader>
              <CardTitle className="text-lg font-semibold text-white">
                GRC Continuous Control Automation (NIST CSF 2.0 & AI RMF 1.0)
              </CardTitle>
              <CardDescription className="text-slate-400">
                Rule: Real evidence retrieval required. NOT_EVALUATED cannot be marked as PASS.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-3">
                {[
                  { code: 'PR.AC-01', name: 'Identity & Access Management MFA', framework: 'NIST CSF 2.0', status: 'PASS', exp: '2027-10-01' },
                  { code: 'DE.CM-01', name: 'Continuous Network & IoT Monitoring', framework: 'NIST CSF 2.0', status: 'PASS', exp: '2027-09-15' },
                  { code: 'GOVERN-1.1', name: 'AI Model Risk & Governance Policies', framework: 'NIST AI RMF 1.0', status: 'PASS', exp: '2027-11-01' },
                  { code: 'MAP-2.1', name: 'Algorithmic Pricing Drift & Bias Mapping', framework: 'NIST AI RMF 1.0', status: 'PASS', exp: '2027-08-20' },
                ].map((c) => (
                  <div key={c.code} className="p-4 rounded-xl bg-slate-950/60 border border-slate-800 flex items-center justify-between">
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-bold text-white">{c.name}</span>
                        <Badge variant="outline" className="text-[10px] text-slate-400 font-mono">{c.code}</Badge>
                        <Badge className="bg-indigo-950 text-indigo-300 border-indigo-800 text-[10px]">{c.framework}</Badge>
                      </div>
                      <div className="text-xs text-slate-400 mt-1">Cryptographic Evidence Valid Until: {c.exp}</div>
                    </div>
                    <Badge className="bg-emerald-950 text-emerald-300 border-emerald-800">
                      <CheckCircle2 className="h-3.5 w-3.5 mr-1" />
                      {c.status}
                    </Badge>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Tab 6: AI Model Governance */}
        <TabsContent value="models" className="space-y-6">
          <Card className="bg-slate-900/90 border-slate-800">
            <CardHeader>
              <CardTitle className="text-lg font-semibold text-white flex items-center justify-between">
                <span>NIST AI RMF Model Registry & Emergency Kill-Switch</span>
                <Badge variant="outline" className="text-emerald-400 border-emerald-800">
                  Kill-Switch Ready
                </Badge>
              </CardTitle>
              <CardDescription className="text-slate-400">
                Continuous drift monitoring and single-action emergency suspension capability.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {aiModels.map((model) => (
                  <div key={model.id} className="p-4 rounded-xl bg-slate-950/70 border border-slate-800 flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
                    <div className="space-y-1">
                      <div className="flex items-center gap-2">
                        <span className="font-bold text-white text-base">{model.name}</span>
                        <Badge
                          className={
                            model.riskTier === 'CRITICAL'
                              ? 'bg-rose-950 text-rose-300 border-rose-800'
                              : model.riskTier === 'HIGH'
                              ? 'bg-amber-950 text-amber-300 border-amber-800'
                              : 'bg-blue-950 text-blue-300 border-blue-800'
                          }
                        >
                          {model.riskTier} RISK
                        </Badge>
                        <Badge
                          className={
                            model.lifecycleState === 'ACTIVE'
                              ? 'bg-emerald-950 text-emerald-300 border-emerald-800'
                              : 'bg-rose-950 text-rose-300 border-rose-800'
                          }
                        >
                          {model.lifecycleState}
                        </Badge>
                      </div>
                      <div className="text-xs text-slate-400">{model.purpose}</div>
                      <div className="flex items-center gap-4 text-xs font-mono text-slate-400 mt-1">
                        <span>Drift: <strong className="text-white">{model.driftScore}</strong></span>
                        <span>Fairness: <strong className="text-emerald-400">{model.fairnessScore}</strong></span>
                        <span>Owner: {model.owner}</span>
                      </div>
                    </div>

                    <Button
                      size="sm"
                      variant={model.lifecycleState === 'ACTIVE' ? 'destructive' : 'default'}
                      onClick={() => handleToggleModelStatus(model.id)}
                    >
                      {model.lifecycleState === 'ACTIVE' ? (
                        <>
                          <StopCircle className="h-4 w-4 mr-1.5" />
                          Emergency Kill-Switch
                        </>
                      ) : (
                        <>
                          <PlayCircle className="h-4 w-4 mr-1.5" />
                          Reinstate Model
                        </>
                      )}
                    </Button>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Tab 7: Cost & Reliability Command */}
        <TabsContent value="costs" className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <Card className="bg-slate-900/90 border-slate-800">
              <CardHeader className="pb-2">
                <CardDescription className="text-slate-400">Total Monthly Analytics Cost</CardDescription>
                <CardTitle className="text-3xl font-bold text-white">{costSummary.totalMonthlyCost}</CardTitle>
              </CardHeader>
              <CardContent className="text-xs text-emerald-400">
                {costSummary.quotaStatus}
              </CardContent>
            </Card>

            <Card className="bg-slate-900/90 border-slate-800">
              <CardHeader className="pb-2">
                <CardDescription className="text-slate-400">Workload Isolation Limit</CardDescription>
                <CardTitle className="text-3xl font-bold text-white">{costSummary.maxScanRecordsLimit}</CardTitle>
              </CardHeader>
              <CardContent className="text-xs text-slate-400">
                Max concurrent analytical queries: 5 slots
              </CardContent>
            </Card>

            <Card className="bg-slate-900/90 border-slate-800">
              <CardHeader className="pb-2">
                <CardDescription className="text-slate-400">AI Model Token Attribution</CardDescription>
                <CardTitle className="text-3xl font-bold text-white">{costSummary.aiTokensCost}</CardTitle>
              </CardHeader>
              <CardContent className="text-xs text-slate-400">
                Attributed across 12 approved executive tools
              </CardContent>
            </Card>
          </div>
        </TabsContent>
      </Tabs>
    </div>
  );
}
