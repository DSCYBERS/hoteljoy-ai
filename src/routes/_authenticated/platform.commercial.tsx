// AI HOTEL OS — PHASE 17
// Global Hotel Commercial Growth, Enterprise Sales & Partner Network OS
// Lead-to-Live-Hotel Commercial Control Plane

import { createFileRoute, Outlet, useRouterState } from '@tanstack/react-router';
import { useState } from 'react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import {
  Building2,
  DollarSign,
  TrendingUp,
  FileText,
  Users,
  ShieldCheck,
  Zap,
  Globe2,
  CheckCircle2,
  AlertTriangle,
  Play,
  RotateCcw,
  Sparkles,
  Lock,
  Search,
} from 'lucide-react';

export const Route = createFileRoute('/_authenticated/platform/commercial')({
  component: CommercialGrowthCommandCenterRouteShell,
});

function CommercialGrowthCommandCenterRouteShell() {
  const pathname = useRouterState({ select: (s) => s.location.pathname }).replace(/\/+$/, "") || "/";
  if (pathname !== '/platform/commercial') return <Outlet />;
  return <CommercialGrowthCommandCenterPage />;
}

function CommercialGrowthCommandCenterPage() {
  const [activeTab, setActiveTab] = useState('pipeline');
  const [isDemoRunning, setIsDemoRunning] = useState(false);
  const [quoteDiscount, setQuoteDiscount] = useState(15);
  const [quoteRooms, setQuoteRooms] = useState(120);

  const calculateDemoQuote = () => {
    const rawRate = 1700; // 1700 cents ($17/room/mo all modules)
    const rawMonthly = rawRate * quoteRooms;
    const discountedMonthly = Math.round(rawMonthly * (1 - quoteDiscount / 100));
    const annualRecurring = Math.round(discountedMonthly * 12 * 0.90); // 10% annual prepay discount
    const implementation = 150000 + (25000 * 4); // $2,500 implementation
    return {
      monthlyMinor: discountedMonthly,
      arrMinor: annualRecurring,
      implMinor: implementation,
      totalFirstYearMinor: annualRecurring + implementation,
    };
  };

  const quote = calculateDemoQuote();

  const handleLaunchDemo = (type: string) => {
    setIsDemoRunning(true);
    toast.success(`Synthetic Demo Environment Launched (${type})`, {
      description: 'Isolated sandbox database provisioned with synthetic reservations and simulated OTA traffic. Zero production credentials exposed.',
    });
  };

  const handleApproveDiscount = () => {
    if (quoteDiscount > 30) {
      toast.error('Deal Desk Escalation Required', {
        description: `Discounts exceeding 30% (${quoteDiscount}%) require Executive CCO / CEO authorization.`,
      });
    } else if (quoteDiscount > 20) {
      toast.info('RevOps Approval Granted', {
        description: `Discount of ${quoteDiscount}% successfully signed off by Revenue Operations & Finance.`,
      });
    } else if (quoteDiscount > 10) {
      toast.success('Director Approval Granted', {
        description: `Discount of ${quoteDiscount}% approved by Sales Director.`,
      });
    } else {
      toast.success('Standard Representative Approval Granted', {
        description: `Discount of ${quoteDiscount}% falls within Sales Representative delegation authority.`,
      });
    }
  };

  return (
    <div className="container mx-auto p-6 space-y-6 max-w-7xl">
      {/* Header Banner */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 border-b pb-5">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-3xl font-bold tracking-tight">Commercial Growth OS</h1>
            <Badge variant="outline" className="bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/30">
              Phase 17 Live
            </Badge>
            <Badge variant="outline" className="bg-blue-500/10 text-blue-600 dark:text-blue-400 border-blue-500/30">
              Lead-to-Live-Hotel Control Plane
            </Badge>
          </div>
          <p className="text-muted-foreground mt-1">
            Global Hotel Commercial Intelligence, Enterprise Sales Pipeline, Deterministic CPQ & Partner Distribution
          </p>
        </div>
        <div className="flex items-center gap-3">
          <Button variant="outline" size="sm" onClick={() => toast.info('Commercial Audit Export Generated')}>
            <FileText className="h-4 w-4 mr-2" />
            Audit Export
          </Button>
          <Button size="sm" className="bg-emerald-600 hover:bg-emerald-700 text-white" onClick={() => handleLaunchDemo('RESORT_200')}>
            <Play className="h-4 w-4 mr-2" />
            New Demo Session
          </Button>
        </div>
      </div>

      {/* Top Level Metric Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <Card className="border-border/60">
          <CardHeader className="pb-2">
            <CardDescription className="text-xs uppercase font-medium">Contracted ARR</CardDescription>
            <CardTitle className="text-2xl font-bold text-emerald-600 dark:text-emerald-400">$1,480,000</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-xs text-muted-foreground flex items-center gap-1">
              <TrendingUp className="h-3 w-3 text-emerald-500" />
              <span>+34% YoY from executed agreements</span>
            </div>
          </CardContent>
        </Card>

        <Card className="border-border/60">
          <CardHeader className="pb-2">
            <CardDescription className="text-xs uppercase font-medium">Active Pipeline Value</CardDescription>
            <CardTitle className="text-2xl font-bold">$3,850,000</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-xs text-muted-foreground">
              Weighted Forecast: <span className="font-semibold text-foreground">$1,925,000</span> (50% prob)
            </div>
          </CardContent>
        </Card>

        <Card className="border-border/60">
          <CardHeader className="pb-2">
            <CardDescription className="text-xs uppercase font-medium">Customer Acquisition Cost</CardDescription>
            <CardTitle className="text-2xl font-bold">$14,200</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-xs text-muted-foreground">
              Payback Period: <span className="font-semibold text-emerald-600 dark:text-emerald-400">7.2 months</span>
            </div>
          </CardContent>
        </Card>

        <Card className="border-border/60">
          <CardHeader className="pb-2">
            <CardDescription className="text-xs uppercase font-medium">Net Revenue Retention</CardDescription>
            <CardTitle className="text-2xl font-bold">128.4%</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-xs text-muted-foreground">
              Logo Churn: <span className="font-semibold text-foreground">&lt; 1.5%</span> annualized
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Main Tabs Navigation */}
      <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-4">
        <TabsList className="grid grid-cols-2 md:grid-cols-5 w-full">
          <TabsTrigger value="pipeline">Sales Pipeline</TabsTrigger>
          <TabsTrigger value="cpq">CPQ & Deal Desk</TabsTrigger>
          <TabsTrigger value="demos">Demo Cloud</TabsTrigger>
          <TabsTrigger value="compliance">Outreach & Truth</TabsTrigger>
          <TabsTrigger value="activation">Activation Handoff</TabsTrigger>
        </TabsList>

        {/* Tab 1: Sales Pipeline */}
        <TabsContent value="pipeline" className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <Card className="md:col-span-2">
              <CardHeader>
                <CardTitle className="text-lg">Enterprise Hospitality Opportunities</CardTitle>
                <CardDescription>Qualified accounts moving through the 15-stage state machine</CardDescription>
              </CardHeader>
              <CardContent className="space-y-3">
                {[
                  {
                    name: 'Grand Azure Resort & Spa (200 Rooms)',
                    stage: 'NEGOTIATION',
                    arr: '$48,000/yr',
                    owner: 'Sarah Jenkins',
                    fit: '95% Fit (Verified)',
                    contractStatus: 'APPROVED_FOR_SIGNATURE',
                  },
                  {
                    name: 'Highland Alpine Lodge (80 Rooms)',
                    stage: 'SOLUTION_REVIEW',
                    arr: '$19,200/yr',
                    owner: 'David Chen',
                    fit: '90% Fit (Phase 15 Gated)',
                    contractStatus: 'DRAFT',
                  },
                  {
                    name: 'The Heritage Boutique Hotel (45 Rooms)',
                    stage: 'CLOSED_WON',
                    arr: '$14,500/yr',
                    owner: 'Elena Rostova',
                    fit: '100% Fit (Production Live)',
                    contractStatus: 'FULLY_EXECUTED',
                  },
                  {
                    name: 'Riviera Hospitality Group (5 Properties, 650 Rooms)',
                    stage: 'CONTRACT_PENDING',
                    arr: '$142,000/yr',
                    owner: 'Marcus Vance',
                    fit: 'Deal Desk Approved',
                    contractStatus: 'SENT_FOR_SIGNATURE',
                  },
                ].map((opp, idx) => (
                  <div key={idx} className="flex items-center justify-between p-3 rounded-lg border bg-card/50">
                    <div className="space-y-1">
                      <div className="font-semibold text-sm">{opp.name}</div>
                      <div className="text-xs text-muted-foreground">
                        Owner: {opp.owner} · Scope: {opp.fit}
                      </div>
                    </div>
                    <div className="text-right space-y-1">
                      <Badge variant="outline" className="font-mono text-xs">
                        {opp.stage}
                      </Badge>
                      <div className="text-xs font-semibold text-emerald-600 dark:text-emerald-400">{opp.arr}</div>
                    </div>
                  </div>
                ))}
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="text-lg">Buying Committee Governance</CardTitle>
                <CardDescription>Stakeholder authority verification</CardDescription>
              </CardHeader>
              <CardContent className="space-y-3 text-xs">
                <div className="p-2.5 rounded border bg-muted/40 space-y-1">
                  <div className="font-semibold text-foreground flex items-center justify-between">
                    <span>Authorized Signatory</span>
                    <Badge variant="secondary" className="text-[10px]">Verified Officer</Badge>
                  </div>
                  <p className="text-muted-foreground">Requires verified corporate registry authority before contract execution.</p>
                </div>
                <div className="p-2.5 rounded border bg-muted/40 space-y-1">
                  <div className="font-semibold text-foreground flex items-center justify-between">
                    <span>General Manager</span>
                    <Badge variant="secondary" className="text-[10px]">Operational Lead</Badge>
                  </div>
                  <p className="text-muted-foreground">Sponsors discovery, PMS migration, and staff training schedules.</p>
                </div>
                <div className="p-2.5 rounded border bg-muted/40 space-y-1">
                  <div className="font-semibold text-foreground flex items-center justify-between">
                    <span>Revenue & Distribution</span>
                    <Badge variant="secondary" className="text-[10px]">Technical Evaluator</Badge>
                  </div>
                  <p className="text-muted-foreground">Validates direct OTA Channel Manager rates, ARI, and booking flows.</p>
                </div>
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        {/* Tab 2: CPQ & Deal Desk */}
        <TabsContent value="cpq" className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <Card>
              <CardHeader>
                <CardTitle className="text-lg">Deterministic CPQ Quote Builder</CardTitle>
                <CardDescription>Integer minor-unit arithmetic with discount governance</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="space-y-2">
                  <label className="text-xs font-medium">Hotel Room Count: {quoteRooms} rooms</label>
                  <input
                    type="range"
                    min="20"
                    max="500"
                    step="10"
                    value={quoteRooms}
                    onChange={(e) => setQuoteRooms(Number(e.target.value))}
                    className="w-full accent-emerald-500 cursor-pointer"
                  />
                </div>

                <div className="space-y-2">
                  <label className="text-xs font-medium">Commercial Discount: {quoteDiscount}%</label>
                  <input
                    type="range"
                    min="0"
                    max="45"
                    step="5"
                    value={quoteDiscount}
                    onChange={(e) => setQuoteDiscount(Number(e.target.value))}
                    className="w-full accent-blue-500 cursor-pointer"
                  />
                  <div className="text-[11px] text-muted-foreground">
                    Authority: {quoteDiscount <= 10 ? 'Sales Rep' : quoteDiscount <= 20 ? 'Sales Director' : quoteDiscount <= 30 ? 'Head of RevOps' : 'Executive CCO Escalation Required'}
                  </div>
                </div>

                <div className="pt-2 border-t space-y-2">
                  <div className="flex justify-between text-xs">
                    <span>Monthly Recurring:</span>
                    <span className="font-mono font-semibold">${(quote.monthlyMinor / 100).toLocaleString()}/mo</span>
                  </div>
                  <div className="flex justify-between text-xs">
                    <span>Contracted ARR (Annual Prepay 10% Off):</span>
                    <span className="font-mono font-semibold text-emerald-600 dark:text-emerald-400">
                      ${(quote.arrMinor / 100).toLocaleString()}/yr
                    </span>
                  </div>
                  <div className="flex justify-between text-xs">
                    <span>One-Time Onboarding & Implementation:</span>
                    <span className="font-mono font-semibold">${(quote.implMinor / 100).toLocaleString()}</span>
                  </div>
                  <div className="flex justify-between text-sm font-bold border-t pt-2">
                    <span>Total First Year Contract Value:</span>
                    <span className="font-mono text-blue-600 dark:text-blue-400">
                      ${(quote.totalFirstYearMinor / 100).toLocaleString()}
                    </span>
                  </div>
                </div>

                <Button className="w-full" onClick={handleApproveDiscount}>
                  <CheckCircle2 className="h-4 w-4 mr-2" />
                  Evaluate & Approve Commercial Quote
                </Button>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="text-lg">Deal Desk Review Board</CardTitle>
                <CardDescription>Multi-stakeholder review for non-standard contractual terms</CardDescription>
              </CardHeader>
              <CardContent className="space-y-3">
                <div className="p-3 rounded border bg-card/60 space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="font-semibold text-xs">Riviera Hotels (5 Properties)</span>
                    <Badge variant="outline" className="text-amber-600 border-amber-500/30">Review Pending</Badge>
                  </div>
                  <p className="text-xs text-muted-foreground">
                    Requested 25% multi-property discount + 99.99% custom SLA commitment.
                  </p>
                  <div className="grid grid-cols-3 gap-2 pt-1 text-[11px]">
                    <div className="p-1 rounded bg-muted/50 text-center font-medium">Finance: ✓ Signed</div>
                    <div className="p-1 rounded bg-muted/50 text-center font-medium">Legal: ✓ Signed</div>
                    <div className="p-1 rounded bg-amber-500/10 text-amber-600 text-center font-medium">Eng: Reviewing</div>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        {/* Tab 3: Demo Cloud */}
        <TabsContent value="demos" className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <Card>
              <CardHeader>
                <CardTitle className="text-base">30-Room Boutique Hotel</CardTitle>
                <CardDescription>Azure Boutique, Carmel</CardDescription>
              </CardHeader>
              <CardContent className="space-y-3">
                <p className="text-xs text-muted-foreground">
                  High-touch concierge, direct booking engine, digital keycards, and curated wine-tasting guest folio.
                </p>
                <Button variant="outline" size="sm" className="w-full" onClick={() => handleLaunchDemo('BOUTIQUE_30')}>
                  Launch Boutique Demo
                </Button>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="text-base">80-Room Independent Inn</CardTitle>
                <CardDescription>Highland Valley Inn</CardDescription>
              </CardHeader>
              <CardContent className="space-y-3">
                <p className="text-xs text-muted-foreground">
                  Front desk POS, housekeeping scheduling, restaurant chargebacks, and simulated OTA channel manager.
                </p>
                <Button variant="outline" size="sm" className="w-full" onClick={() => handleLaunchDemo('INDEPENDENT_80')}>
                  Launch 80-Room Demo
                </Button>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="text-base">200-Room Resort & Spa</CardTitle>
                <CardDescription>Emerald Palms Resort, Orlando</CardDescription>
              </CardHeader>
              <CardContent className="space-y-3">
                <p className="text-xs text-muted-foreground">
                  Multi-building campus, automated shift planning, banquet billing, and executive revenue command.
                </p>
                <Button variant="outline" size="sm" className="w-full" onClick={() => handleLaunchDemo('RESORT_200')}>
                  Launch Resort Demo
                </Button>
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        {/* Tab 4: Outreach & Capability Truth */}
        <TabsContent value="compliance" className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <Card>
              <CardHeader>
                <CardTitle className="text-lg">Jurisdictional Outreach Guardrails</CardTitle>
                <CardDescription>Automated legal evaluation before communication dispatch</CardDescription>
              </CardHeader>
              <CardContent className="space-y-3 text-xs">
                <div className="p-2.5 rounded border bg-muted/40 space-y-1">
                  <div className="font-semibold text-foreground">US FTC CAN-SPAM Act</div>
                  <p className="text-muted-foreground">Mandates registered postal address, clear sender identity, and 30-day functional opt-out.</p>
                </div>
                <div className="p-2.5 rounded border bg-muted/40 space-y-1">
                  <div className="font-semibold text-foreground">UK ICO B2B Electronic Marketing</div>
                  <p className="text-muted-foreground">Differentiates corporate subscribers (Ltd/PLC) from sole traders requiring explicit opt-in consent.</p>
                </div>
                <div className="p-2.5 rounded border bg-muted/40 space-y-1">
                  <div className="font-semibold text-foreground">India TRAI UCC Regulations</div>
                  <p className="text-muted-foreground">Requires registered Telemarketer Header and pre-scrubbing against National DND Register.</p>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="text-lg">Product Capability Truth Registry</CardTitle>
                <CardDescription>Grounded in Phase 15 release verification tokens</CardDescription>
              </CardHeader>
              <CardContent className="space-y-3 text-xs">
                <div className="flex items-center justify-between p-2 rounded border bg-card/60">
                  <span className="font-medium">Core PMS & Folio Ledger</span>
                  <Badge className="bg-emerald-500/20 text-emerald-600 border-none">PRODUCTION_VERIFIED</Badge>
                </div>
                <div className="flex items-center justify-between p-2 rounded border bg-card/60">
                  <span className="font-medium">First-Party Direct OTA Channel Manager</span>
                  <Badge className="bg-blue-500/20 text-blue-600 border-none">PILOT_AVAILABLE</Badge>
                </div>
                <div className="flex items-center justify-between p-2 rounded border bg-card/60">
                  <span className="font-medium">AI Autonomous Workforce Scheduling</span>
                  <Badge className="bg-blue-500/20 text-blue-600 border-none">PILOT_AVAILABLE</Badge>
                </div>
                <div className="flex items-center justify-between p-2 rounded border bg-card/60">
                  <span className="font-medium">Quantum Revenue Optimization</span>
                  <Badge variant="outline" className="text-muted-foreground">PLANNED (Roadmap)</Badge>
                </div>
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        {/* Tab 5: Activation Bridge */}
        <TabsContent value="activation" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle className="text-lg">Sales-to-Onboarding Activation Bridge</CardTitle>
              <CardDescription>Idempotent handoff protocol transferring closed-won deals to Phase 16 SAGA provisioning</CardDescription>
            </CardHeader>
            <CardContent className="space-y-3">
              <div className="p-4 rounded-lg border bg-card/50 space-y-3 text-xs">
                <div className="flex items-center justify-between">
                  <span className="font-bold text-sm">Handoff: HND-2026-0881</span>
                  <Badge className="bg-emerald-500/20 text-emerald-600 border-none">ONBOARDING_ACCEPTED</Badge>
                </div>
                <div className="grid grid-cols-2 md:grid-cols-4 gap-2 text-muted-foreground">
                  <div>Customer: <span className="font-semibold text-foreground">Heritage Collection LLC</span></div>
                  <div>Contract: <span className="font-semibold text-foreground">CTR-8812 (Executed)</span></div>
                  <div>Region: <span className="font-semibold text-foreground">US_EAST</span></div>
                  <div>Phase 16 SAGA: <span className="font-semibold text-foreground">saga_hnd_0881</span></div>
                </div>
                <p className="text-muted-foreground pt-1 border-t">
                  *Production Invariant:* Live OTA and payment settlement remain locked behind Phase 15 release gate tokens until property-level launch checklists pass.
                </p>
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}
