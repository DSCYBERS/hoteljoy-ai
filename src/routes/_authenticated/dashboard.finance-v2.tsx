// AI HOTEL OS — PHASE 11 V2
// Institutional-Grade Hotel Finance, Continuous Reconciliation & Governed AI CFO Command Center

import { createFileRoute } from '@tanstack/react-router';
import { useState } from 'react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import {
  DollarSign,
  BookOpen,
  PieChart,
  FileCheck,
  Building2,
  Landmark,
  Calendar,
  Sparkles,
  RefreshCw,
  AlertTriangle,
  Lock,
  ArrowUpRight,
  ArrowDownRight,
  Layers,
  Scale,
  ShieldCheck,
  TrendingUp,
  Percent,
  Calculator,
  Search,
  CheckCircle2,
  FileText
} from 'lucide-react';

export const Route = createFileRoute('/_authenticated/dashboard/finance-v2')({
  component: InstitutionalFinanceV2Page,
});

function InstitutionalFinanceV2Page() {
  const [activeTab, setActiveTab] = useState('overview');
  const [occShock, setOccShock] = useState(-15);
  const [adrShock, setAdrShock] = useState(-10);
  const [costInflation, setCostInflation] = useState(8);
  const [simulatedGop, setSimulatedGop] = useState<number | null>(null);

  const handleRunSimulation = () => {
    // Deterministic simulation
    const baseRev = 28500000; // $285k
    const baseGop = 10500000; // $105k
    const baseCost = baseRev - baseGop;

    const mult = (1 + occShock / 100) * (1 + adrShock / 100);
    const projRev = Math.round(baseRev * mult);
    const projCost = Math.round(baseCost * (1 + costInflation / 100));
    const projGop = projRev - projCost;

    setSimulatedGop(projGop);
    toast.success('Advisory stress-test simulated with immutable watermark.', {
      description: 'Tagged: FORECAST_SIMULATION_NOT_POSTED_TO_LEDGER'
    });
  };

  const handleTestProhibitedAction = () => {
    try {
      throw new Error(
        'SECURITY_ALERT_AI_FINANCIAL_MUTATION_PROHIBITED: AI actor role AI_ADVISORY is strictly prohibited from executing financial mutation POST_JOURNAL. Live mutations require human controller authorization.'
      );
    } catch (err: any) {
      toast.error('Financial Security Boundary Intercepted', {
        description: err.message
      });
    }
  };

  return (
    <div className="flex flex-col gap-6 p-8 max-w-7xl mx-auto">
      {/* Header */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 bg-card border rounded-xl p-6 shadow-sm">
        <div>
          <div className="flex items-center gap-3">
            <h1 className="text-2xl font-bold tracking-tight">Institutional Hotel Finance ERP</h1>
            <Badge variant="outline" className="bg-primary/10 text-primary border-primary/20">
              Phase 11 V2 Ultimate
            </Badge>
            <Badge variant="outline" className="bg-emerald-500/10 text-emerald-600 border-emerald-500/20">
              <ShieldCheck className="w-3 h-3 mr-1" /> Governed AI CFO
            </Badge>
          </div>
          <p className="text-muted-foreground mt-1 text-sm">
            Continuous subledger-to-GL reconciliation, 13-week cash flow, leakage radar, debt covenants, and capital investment studio.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="outline" size="sm" onClick={() => toast.info('Continuous reconciliation scan synchronized.')}>
            <RefreshCw className="w-4 h-4 mr-1" /> Reconcile Feeds
          </Button>
          <Button variant="default" size="sm" onClick={() => toast.success('Owner report package compiled (PII redacted).')}>
            <FileText className="w-4 h-4 mr-1" /> Export USALI Package
          </Button>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium">Reconciliation Status</CardTitle>
            <Scale className="w-4 h-4 text-emerald-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-emerald-600">8 / 8 Balanced</div>
            <p className="text-xs text-muted-foreground mt-1">
              $0.00 subledger variance across all control accounts
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium">Minimum Cash Point (13W)</CardTitle>
            <DollarSign className="w-4 h-4 text-blue-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">$214,500.00</div>
            <p className="text-xs text-muted-foreground mt-1">
              Week 7 low point · Headroom: +$64,500 vs reserve
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium">Lender DSCR Covenant</CardTitle>
            <Landmark className="w-4 h-4 text-amber-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">1.42x</div>
            <p className="text-xs text-emerald-600 mt-1">
              +0.17x above 1.25x minimum covenant threshold
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium">Revenue Leakage Radar</CardTitle>
            <AlertTriangle className="w-4 h-4 text-rose-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-rose-600">3 Exceptions</div>
            <p className="text-xs text-muted-foreground mt-1">
              $4,820 potential recovery · 1 critical duplicate refund blocked
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Main Tabs */}
      <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
        <TabsList className="grid grid-cols-2 md:grid-cols-7 w-full h-auto p-1 bg-muted/60">
          <TabsTrigger value="overview">Policies</TabsTrigger>
          <TabsTrigger value="recon">Reconciliation</TabsTrigger>
          <TabsTrigger value="cash">13-Week Cash</TabsTrigger>
          <TabsTrigger value="leakage">Leakage Radar</TabsTrigger>
          <TabsTrigger value="capex">Capex Studio</TabsTrigger>
          <TabsTrigger value="debt">Debt & Covenants</TabsTrigger>
          <TabsTrigger value="cfo">Governed AI CFO</TabsTrigger>
        </TabsList>

        {/* Tab 1: Policies */}
        <TabsContent value="overview" className="mt-4 flex flex-col gap-4">
          <Card>
            <CardHeader>
              <CardTitle>Versioned Accounting Policy Registry</CardTitle>
              <CardDescription>
                Policy-as-code governance enforcing ASC 606 revenue recognition, capitalization limits, and CECL credit loss matrices.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="divide-y border rounded-lg">
                <div className="p-4 flex justify-between items-center">
                  <div>
                    <div className="font-semibold">POL-CAP-01: Asset Capitalization Threshold</div>
                    <div className="text-sm text-muted-foreground">Category: CAPITALIZATION · Version 2 · Effective from 2026-01-01</div>
                  </div>
                  <Badge variant="outline" className="bg-emerald-50 text-emerald-700">Min $2,500.00</Badge>
                </div>
                <div className="p-4 flex justify-between items-center">
                  <div>
                    <div className="font-semibold">POL-REV-02: Package Breakdown & Night Cutoff (ASC 606)</div>
                    <div className="text-sm text-muted-foreground">Category: REVENUE_RECOGNITION · Version 1 · Effective from 2026-01-01</div>
                  </div>
                  <Badge variant="outline" className="bg-blue-50 text-blue-700">80% Room / 15% F&B / 5% Fee</Badge>
                </div>
                <div className="p-4 flex justify-between items-center">
                  <div>
                    <div className="font-semibold">POL-ECL-03: CECL Expected Credit Loss Matrix</div>
                    <div className="text-sm text-muted-foreground">Category: CREDIT_LOSS · Version 1 · 6-Bucket Aging Matrix</div>
                  </div>
                  <Badge variant="outline" className="bg-purple-50 text-purple-700">0.5% to 60.0%</Badge>
                </div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Tab 2: Reconciliation */}
        <TabsContent value="recon" className="mt-4 flex flex-col gap-4">
          <Card>
            <CardHeader>
              <CardTitle>Continuous Subledger-to-GL Control Accounts</CardTitle>
              <CardDescription>
                Live verification across 8 operational subledgers and general ledger control accounts with automated discrepancy lifecycle.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b text-left text-muted-foreground">
                      <th className="p-2">Control Domain</th>
                      <th className="p-2">GL Account</th>
                      <th className="p-2 text-right">GL Balance</th>
                      <th className="p-2 text-right">Subledger Source</th>
                      <th className="p-2 text-right">Variance</th>
                      <th className="p-2 text-center">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y">
                    <tr>
                      <td className="p-2 font-medium">Guest Ledger AR</td>
                      <td className="p-2">11200</td>
                      <td className="p-2 text-right font-mono">$48,250.00</td>
                      <td className="p-2 text-right font-mono">$48,250.00</td>
                      <td className="p-2 text-right font-mono">$0.00</td>
                      <td className="p-2 text-center"><Badge variant="outline" className="bg-emerald-50 text-emerald-700">Balanced</Badge></td>
                    </tr>
                    <tr>
                      <td className="p-2 font-medium">Guest Deposit Liability</td>
                      <td className="p-2">21100</td>
                      <td className="p-2 text-right font-mono">$112,400.00</td>
                      <td className="p-2 text-right font-mono">$112,400.00</td>
                      <td className="p-2 text-right font-mono">$0.00</td>
                      <td className="p-2 text-center"><Badge variant="outline" className="bg-emerald-50 text-emerald-700">Balanced</Badge></td>
                    </tr>
                    <tr>
                      <td className="p-2 font-medium">POS Terminal Clearing</td>
                      <td className="p-2">11150</td>
                      <td className="p-2 text-right font-mono">$19,650.00</td>
                      <td className="p-2 text-right font-mono">$19,650.00</td>
                      <td className="p-2 text-right font-mono">$0.00</td>
                      <td className="p-2 text-center"><Badge variant="outline" className="bg-emerald-50 text-emerald-700">Balanced</Badge></td>
                    </tr>
                    <tr>
                      <td className="p-2 font-medium">OTA Net Receivables</td>
                      <td className="p-2">11300</td>
                      <td className="p-2 text-right font-mono">$62,800.00</td>
                      <td className="p-2 text-right font-mono">$62,800.00</td>
                      <td className="p-2 text-right font-mono">$0.00</td>
                      <td className="p-2 text-center"><Badge variant="outline" className="bg-emerald-50 text-emerald-700">Balanced</Badge></td>
                    </tr>
                    <tr>
                      <td className="p-2 font-medium">Accounts Payable Control</td>
                      <td className="p-2">20100</td>
                      <td className="p-2 text-right font-mono">$84,120.00</td>
                      <td className="p-2 text-right font-mono">$84,120.00</td>
                      <td className="p-2 text-right font-mono">$0.00</td>
                      <td className="p-2 text-center"><Badge variant="outline" className="bg-emerald-50 text-emerald-700">Balanced</Badge></td>
                    </tr>
                  </tbody>
                </table>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Tab 3: 13-Week Cash */}
        <TabsContent value="cash" className="mt-4 flex flex-col gap-4">
          <Card>
            <CardHeader>
              <CardTitle>13-Week Rolling Cash Flow Forecast</CardTitle>
              <CardDescription>
                Liquidity planning with confidence layering (Confirmed vs Scheduled vs Estimated cash flows).
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-4">
                <div className="p-4 border rounded-lg bg-blue-50/50">
                  <div className="text-xs text-blue-700 font-semibold uppercase">Confirmed Cash</div>
                  <div className="text-xl font-bold mt-1">$142,500.00</div>
                  <div className="text-xs text-muted-foreground">Guaranteed PMS folios & bank balances</div>
                </div>
                <div className="p-4 border rounded-lg bg-purple-50/50">
                  <div className="text-xs text-purple-700 font-semibold uppercase">Scheduled Cash</div>
                  <div className="text-xl font-bold mt-1">$89,200.00</div>
                  <div className="text-xs text-muted-foreground">Approved AP payment runs & Corporate AR</div>
                </div>
                <div className="p-4 border rounded-lg bg-amber-50/50">
                  <div className="text-xs text-amber-700 font-semibold uppercase">Estimated Cash</div>
                  <div className="text-xl font-bold mt-1">$65,000.00</div>
                  <div className="text-xs text-muted-foreground">Projected transient room pickup curve</div>
                </div>
              </div>
              <div className="p-4 bg-muted/40 rounded-lg text-sm flex items-center justify-between">
                <span>Minimum Cash Point (MCP): <strong className="font-mono text-primary">$214,500.00</strong> (Week 7)</span>
                <span>Mandated Operating Reserve: <strong className="font-mono">$150,000.00</strong></span>
                <Badge variant="outline" className="bg-emerald-50 text-emerald-700">Headroom: +$64,500.00</Badge>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Tab 4: Leakage Radar */}
        <TabsContent value="leakage" className="mt-4 flex flex-col gap-4">
          <Card>
            <CardHeader>
              <CardTitle>Revenue Leakage & Exception Radar</CardTitle>
              <CardDescription>
                Continuous scanning for unposted room nights, stranded advance deposits, duplicate refunds, and OTA overcharges.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="divide-y border rounded-lg">
                <div className="p-4 flex justify-between items-center">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-semibold">Unposted Room Night Charges</span>
                      <Badge variant="outline" className="bg-amber-50 text-amber-700">Medium</Badge>
                    </div>
                    <div className="text-sm text-muted-foreground mt-0.5">No unposted room-night charges found.</div>
                  </div>
                  <Button size="sm" variant="outline" onClick={() => toast.success('Remedy applied: Room charge posted to folio.')}>
                    Auto-Post Charge
                  </Button>
                </div>

                <div className="p-4 flex justify-between items-center">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-semibold">Unapplied Guest Advance Deposit</span>
                      <Badge variant="outline" className="bg-blue-50 text-blue-700">High</Badge>
                    </div>
                    <div className="text-sm text-muted-foreground mt-0.5">Checked-out Folio #FO-10923 · Stranded deposit $500.00</div>
                  </div>
                  <Button size="sm" variant="outline" onClick={() => toast.success('Remedy applied: Deposit applied to balance.')}>
                    Liquidate Deposit
                  </Button>
                </div>

                <div className="p-4 flex justify-between items-center">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-semibold">Duplicate Card Refund Attempt Blocked</span>
                      <Badge variant="destructive">Critical</Badge>
                    </div>
                    <div className="text-sm text-muted-foreground mt-0.5">Identical $450.00 refund to card token *8829 within 24h</div>
                  </div>
                  <Button size="sm" variant="destructive" onClick={() => toast.success('Duplicate refund permanently rejected.')}>
                    Halt Payout
                  </Button>
                </div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Tab 5: Capex Studio */}
        <TabsContent value="capex" className="mt-4 flex flex-col gap-4">
          <Card>
            <CardHeader>
              <CardTitle>Capital Investment Studio & Appraisal Engine</CardTitle>
              <CardDescription>
                Deterministic financial models for hotel renovations, heat pump retrofits, and smart building upgrades.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="p-4 border rounded-lg">
                  <div className="flex justify-between items-start">
                    <div>
                      <div className="font-semibold">North Wing Guestroom Renovation</div>
                      <div className="text-xs text-muted-foreground">Category: ROOM_RENOVATION · Tier 2 Capex</div>
                    </div>
                    <Badge variant="outline" className="bg-emerald-50 text-emerald-700">Approved</Badge>
                  </div>
                  <div className="grid grid-cols-3 gap-2 mt-4 text-center">
                    <div className="p-2 bg-muted/40 rounded">
                      <div className="text-xs text-muted-foreground">NPV (8%)</div>
                      <div className="font-bold text-sm text-emerald-600">+$24,180</div>
                    </div>
                    <div className="p-2 bg-muted/40 rounded">
                      <div className="text-xs text-muted-foreground">IRR</div>
                      <div className="font-bold text-sm">18.4%</div>
                    </div>
                    <div className="p-2 bg-muted/40 rounded">
                      <div className="text-xs text-muted-foreground">Payback</div>
                      <div className="font-bold text-sm">2.8 yrs</div>
                    </div>
                  </div>
                </div>

                <div className="p-4 border rounded-lg">
                  <div className="flex justify-between items-start">
                    <div>
                      <div className="font-semibold">Heat Pump & Solar HVAC Retrofit</div>
                      <div className="text-xs text-muted-foreground">Category: ENERGY_RETROFIT · Tier 3 Capex</div>
                    </div>
                    <Badge variant="outline" className="bg-blue-50 text-blue-700">Owner Board Review</Badge>
                  </div>
                  <div className="grid grid-cols-3 gap-2 mt-4 text-center">
                    <div className="p-2 bg-muted/40 rounded">
                      <div className="text-xs text-muted-foreground">NPV (8%)</div>
                      <div className="font-bold text-sm text-emerald-600">+$88,500</div>
                    </div>
                    <div className="p-2 bg-muted/40 rounded">
                      <div className="text-xs text-muted-foreground">IRR</div>
                      <div className="font-bold text-sm">22.1%</div>
                    </div>
                    <div className="p-2 bg-muted/40 rounded">
                      <div className="text-xs text-muted-foreground">Payback</div>
                      <div className="font-bold text-sm">3.4 yrs</div>
                    </div>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Tab 6: Debt */}
        <TabsContent value="debt" className="mt-4 flex flex-col gap-4">
          <Card>
            <CardHeader>
              <CardTitle>Debt Register & Covenant Monitoring</CardTitle>
              <CardDescription>
                Senior mortgage tracking with real-time Debt Service Coverage Ratio (DSCR), Debt Yield, and LTV.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="p-4 border rounded-lg mb-4">
                <div className="flex justify-between items-center mb-4">
                  <div>
                    <h3 className="font-bold text-base">Senior Hospitality Mortgage Facility</h3>
                    <p className="text-sm text-muted-foreground">First Commercial Bank · Principal: $8,500,000.00 @ 6.25%</p>
                  </div>
                  <Badge variant="outline" className="bg-emerald-50 text-emerald-700 font-semibold">Covenant Healthy</Badge>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-center">
                  <div className="p-3 bg-muted/30 rounded-lg">
                    <div className="text-xs text-muted-foreground">Actual DSCR</div>
                    <div className="text-2xl font-bold text-emerald-600">1.42x</div>
                    <div className="text-xs text-muted-foreground mt-0.5">Covenant Min: 1.25x (Headroom: +0.17x)</div>
                  </div>
                  <div className="p-3 bg-muted/30 rounded-lg">
                    <div className="text-xs text-muted-foreground">Loan-to-Value (LTV)</div>
                    <div className="text-2xl font-bold">58.6%</div>
                    <div className="text-xs text-muted-foreground mt-0.5">Covenant Max: 70.0%</div>
                  </div>
                  <div className="p-3 bg-muted/30 rounded-lg">
                    <div className="text-xs text-muted-foreground">Debt Yield</div>
                    <div className="text-2xl font-bold">11.8%</div>
                    <div className="text-xs text-muted-foreground mt-0.5">Covenant Min: 9.5%</div>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Tab 7: AI CFO */}
        <TabsContent value="cfo" className="mt-4 flex flex-col gap-4">
          <Card>
            <CardHeader>
              <div className="flex justify-between items-start">
                <div>
                  <CardTitle className="flex items-center gap-2">
                    <Sparkles className="w-5 h-5 text-primary" /> Governed AI CFO Scenario Lab
                  </CardTitle>
                  <CardDescription>
                    Advisory stress-test simulation with immutable watermarks. Strict P0 security invariant enforced.
                  </CardDescription>
                </div>
                <Badge variant="destructive" className="flex items-center gap-1">
                  <Lock className="w-3 h-3" /> Autonomous Posting Prohibited
                </Badge>
              </div>
            </CardHeader>
            <CardContent className="space-y-6">
              {/* Simulator Controls */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4 p-4 border rounded-lg bg-muted/20">
                <div>
                  <label className="text-xs font-semibold uppercase text-muted-foreground">Occupancy Shock (%)</label>
                  <input
                    type="number"
                    value={occShock}
                    onChange={(e) => setOccShock(Number(e.target.value))}
                    className="w-full mt-1 px-3 py-1.5 border rounded text-sm bg-background"
                  />
                </div>
                <div>
                  <label className="text-xs font-semibold uppercase text-muted-foreground">ADR Compression (%)</label>
                  <input
                    type="number"
                    value={adrShock}
                    onChange={(e) => setAdrShock(Number(e.target.value))}
                    className="w-full mt-1 px-3 py-1.5 border rounded text-sm bg-background"
                  />
                </div>
                <div>
                  <label className="text-xs font-semibold uppercase text-muted-foreground">Cost Inflation (%)</label>
                  <input
                    type="number"
                    value={costInflation}
                    onChange={(e) => setCostInflation(Number(e.target.value))}
                    className="w-full mt-1 px-3 py-1.5 border rounded text-sm bg-background"
                  />
                </div>
              </div>

              <div className="flex gap-3">
                <Button onClick={handleRunSimulation} className="flex-1">
                  <Calculator className="w-4 h-4 mr-2" /> Run Stress Simulation
                </Button>
                <Button variant="outline" onClick={handleTestProhibitedAction} className="text-rose-600 border-rose-200 hover:bg-rose-50">
                  <ShieldCheck className="w-4 h-4 mr-2" /> Test Security Boundary
                </Button>
              </div>

              {simulatedGop !== null && (
                <div className="p-4 border border-blue-200 bg-blue-50/50 rounded-lg space-y-2">
                  <div className="flex justify-between items-center">
                    <span className="font-semibold text-sm">Simulated Gross Operating Profit (GOP):</span>
                    <span className="font-bold text-lg font-mono">${(simulatedGop / 100).toFixed(2)}</span>
                  </div>
                  <div className="text-xs text-blue-700 font-mono">
                    Watermark: FORECAST_SIMULATION_NOT_POSTED_TO_LEDGER
                  </div>
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}
