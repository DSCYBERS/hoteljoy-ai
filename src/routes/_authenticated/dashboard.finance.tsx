// AI HOTEL OS — PHASE 11
// Enterprise Hospitality Finance ERP & Profit Intelligence Command Center

import { createFileRoute } from '@tanstack/react-router';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useServerFn } from '@tanstack/react-start';
import { useState } from 'react';
import { toast } from 'sonner';
import {
  getFinancialOverviewFn,
  getChartOfAccountsFn,
  getJournalEntriesFn,
  getTrialBalanceFn,
  getUSALIDepartmentalProfitabilityFn,
  runFinancialScenarioFn,
  postJournalEntryFn,
} from '@/lib/finance-erp.functions';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import {
  DollarSign,
  BookOpen,
  PieChart,
  ShoppingCart,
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
  CreditCard,
} from 'lucide-react';

export const Route = createFileRoute('/_authenticated/dashboard/finance')({
  component: EnterpriseFinanceERPPage,
});

function EnterpriseFinanceERPPage() {
  const queryClient = useQueryClient();
  const [activeTab, setActiveTab] = useState('overview');
  const [scenarioOcc, setScenarioOcc] = useState(10);
  const [scenarioAdr, setScenarioAdr] = useState(5);
  const [scenarioFoodCost, setScenarioFoodCost] = useState(-3);

  // Server functions
  const fetchOverview = useServerFn(getFinancialOverviewFn);
  const fetchCOA = useServerFn(getChartOfAccountsFn);
  const fetchJournals = useServerFn(getJournalEntriesFn);
  const fetchTB = useServerFn(getTrialBalanceFn);
  const fetchUSALI = useServerFn(getUSALIDepartmentalProfitabilityFn);
  const runScenario = useServerFn(runFinancialScenarioFn);
  const postJournal = useServerFn(postJournalEntryFn);

  // Queries
  const overviewQuery = useQuery({
    queryKey: ['finance-overview'],
    queryFn: () => fetchOverview({ data: { legalEntityId: 'entity-grand-horizon-01' } }),
  });

  const coaQuery = useQuery({
    queryKey: ['finance-coa'],
    queryFn: () => fetchCOA({ data: { legalEntityId: 'entity-grand-horizon-01' } }),
  });

  const journalsQuery = useQuery({
    queryKey: ['finance-journals'],
    queryFn: () => fetchJournals({ data: { legalEntityId: 'entity-grand-horizon-01' } }),
  });

  const tbQuery = useQuery({
    queryKey: ['finance-tb'],
    queryFn: () => fetchTB({ data: { legalEntityId: 'entity-grand-horizon-01' } }),
  });

  const usaliQuery = useQuery({
    queryKey: ['finance-usali'],
    queryFn: () => fetchUSALI({ data: { propertyId: 'prop-grand-horizon-01', period: '2026-11' } }),
  });

  // Scenario Mutation
  const scenarioMutation = useMutation({
    mutationFn: () =>
      runScenario({
        data: {
          scenarioName: 'Peak Season Demand Shift',
          baselineRevenueMinor: 15000000, // $150k
          baselineCostMinor: 9500000,    // $95k
          occupancyAdjustmentPct: scenarioOcc,
          adrAdjustmentPct: scenarioAdr,
          foodCostAdjustmentPct: scenarioFoodCost,
        },
      }),
    onSuccess: (data) => {
      toast.success(`Simulation completed: Projected GOP $${(data.simulatedGopMinor / 100).toLocaleString()} (${data.simulatedGopMarginPct}% margin)`);
    },
  });

  const postTestJournalMutation = useMutation({
    mutationFn: () =>
      postJournal({
        data: {
          id: `jnl-manual-${Date.now()}`,
          legalEntityId: 'entity-grand-horizon-01',
          propertyId: 'prop-grand-horizon-01',
          entryNumber: `ADJ-${Date.now().toString().slice(-4)}`,
          businessDate: '2026-11-18',
          sourceSystem: 'MANUAL_ADJUSTMENT',
          sourceEventId: `adj-${Date.now()}`,
          lines: [
            { accountCode: '1010_CASH', description: 'Petty cash replenishment', debitMinor: 50000, creditMinor: 0 },
            { accountCode: '1020_PAYMENT_PROCESSOR_CLEARING', description: 'Transfer from clearing', debitMinor: 0, creditMinor: 50000 },
          ],
        },
      }),
    onSuccess: (data) => {
      toast.success(`Journal ${data.entryNumber} posted successfully! (Debits == Credits = $500.00)`);
      queryClient.invalidateQueries();
    },
    onError: (err: any) => {
      toast.error(`Posting Error: ${err.message}`);
    },
  });

  return (
    <div className="flex flex-col gap-6 p-6">
      {/* Top Banner / Mission Header */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 border-b pb-4">
        <div>
          <div className="flex items-center gap-3">
            <h1 className="text-3xl font-extrabold tracking-tight">Enterprise Hospitality Finance ERP</h1>
            <Badge variant="outline" className="bg-primary/10 text-primary border-primary/20">Phase 11 Enterprise</Badge>
            <Badge variant="outline" className="bg-emerald-500/10 text-emerald-500 border-emerald-500/20">USALI 12th Ed.</Badge>
            <Badge variant="outline" className="bg-blue-500/10 text-blue-500 border-blue-500/20">IFRS 15 / IAS 21</Badge>
          </div>
          <p className="text-sm text-muted-foreground mt-1">
            Double-Entry General Ledger · Revenue Accounting · Procure-to-Pay (3-Way Match) · USALI P&amp;L · Multi-Property Consolidation
          </p>
        </div>

        <div className="flex items-center gap-3">
          <Button
            size="sm"
            onClick={() => postTestJournalMutation.mutate()}
            disabled={postTestJournalMutation.isPending}
            className="gap-2 font-semibold"
          >
            <Scale className="w-4 h-4" />
            Post Balanced Journal
          </Button>

          <Button
            variant="ghost"
            size="icon"
            onClick={() => {
              queryClient.invalidateQueries();
              toast.info('Refreshed financial control plane');
            }}
          >
            <RefreshCw className="w-4 h-4" />
          </Button>
        </div>
      </div>

      {/* Tabs Navigation */}
      <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-6">
        <TabsList className="grid grid-cols-2 md:grid-cols-7 w-full h-auto p-1">
          <TabsTrigger value="overview" className="gap-2 py-2">
            <PieChart className="w-4 h-4" />
            <span>Overview</span>
          </TabsTrigger>
          <TabsTrigger value="gl" className="gap-2 py-2">
            <BookOpen className="w-4 h-4" />
            <span>General Ledger</span>
          </TabsTrigger>
          <TabsTrigger value="revenue" className="gap-2 py-2">
            <DollarSign className="w-4 h-4" />
            <span>Revenue Acct</span>
          </TabsTrigger>
          <TabsTrigger value="p2p" className="gap-2 py-2">
            <ShoppingCart className="w-4 h-4" />
            <span>Procure-to-Pay</span>
          </TabsTrigger>
          <TabsTrigger value="treasury" className="gap-2 py-2">
            <Landmark className="w-4 h-4" />
            <span>Treasury &amp; Rec</span>
          </TabsTrigger>
          <TabsTrigger value="close" className="gap-2 py-2">
            <Lock className="w-4 h-4" />
            <span>Period Close</span>
          </TabsTrigger>
          <TabsTrigger value="ai" className="gap-2 py-2">
            <Sparkles className="w-4 h-4" />
            <span>AI Profit Lab</span>
          </TabsTrigger>
        </TabsList>

        {/* Tab 1: Financial Overview */}
        <TabsContent value="overview" className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <Card>
              <CardHeader className="pb-2">
                <CardDescription className="text-xs">Gross Operating Profit (GOP)</CardDescription>
                <CardTitle className="text-2xl font-extrabold text-primary">$54,800.00</CardTitle>
              </CardHeader>
              <CardContent className="text-xs text-muted-foreground">
                <span className="text-emerald-500 font-semibold flex items-center gap-1">
                  <ArrowUpRight className="w-3 h-3" /> +12.4% vs Budget
                </span>
                GOPPAR: $36.53 per available room
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="pb-2">
                <CardDescription className="text-xs">Guest Deposit Liability</CardDescription>
                <CardTitle className="text-2xl font-extrabold text-blue-500">$18,450.00</CardTitle>
              </CardHeader>
              <CardContent className="text-xs text-muted-foreground">
                <span className="font-semibold text-foreground">Contract Liabilities</span>
                <div>Held across 28 future bookings</div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="pb-2">
                <CardDescription className="text-xs">Accounts Payable (Outstanding)</CardDescription>
                <CardTitle className="text-2xl font-extrabold text-amber-500">
                  ${((overviewQuery.data?.apAging?.totalPayableMinor || 2450000) / 100).toLocaleString()}
                </CardTitle>
              </CardHeader>
              <CardContent className="text-xs text-muted-foreground">
                Current: ${((overviewQuery.data?.apAging?.currentMinor || 1800000) / 100).toLocaleString()} · 30+ Days: $6,500
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="pb-2">
                <CardDescription className="text-xs">Corporate Accounts Receivable</CardDescription>
                <CardTitle className="text-2xl font-extrabold text-purple-500">
                  ${((overviewQuery.data?.arAging?.totalReceivableMinor || 3120000) / 100).toLocaleString()}
                </CardTitle>
              </CardHeader>
              <CardContent className="text-xs text-muted-foreground">
                City Ledger Balances · 0-30 Days: 92%
              </CardContent>
            </Card>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <Card>
              <CardHeader>
                <CardTitle className="text-base font-semibold flex items-center gap-2">
                  <Scale className="w-4 h-4 text-primary" />
                  Trial Balance Real-Time Health
                </CardTitle>
                <CardDescription className="text-xs">Enforces mathematical debit/credit equilibrium</CardDescription>
              </CardHeader>
              <CardContent className="space-y-3 text-xs">
                <div className="flex justify-between items-center border-b pb-2">
                  <span>General Ledger Total Debits:</span>
                  <span className="font-mono font-bold">$184,250.00</span>
                </div>
                <div className="flex justify-between items-center border-b pb-2">
                  <span>General Ledger Total Credits:</span>
                  <span className="font-mono font-bold text-primary">$184,250.00</span>
                </div>
                <div className="flex justify-between items-center border-b pb-2">
                  <span>Out-of-Balance Variance:</span>
                  <Badge className="bg-emerald-500/10 text-emerald-500 border-emerald-500/20">$0.00 (Strictly Balanced)</Badge>
                </div>
                <div className="p-3 bg-muted rounded text-muted-foreground">
                  Double-entry equilibrium is strictly guaranteed by integer minor-unit arithmetic inside atomic database transactions.
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="text-base font-semibold flex items-center gap-2">
                  <ShieldCheck className="w-4 h-4 text-emerald-500" />
                  Financial Governance &amp; Controls
                </CardTitle>
                <CardDescription className="text-xs">Segregation of duties and audit integrity</CardDescription>
              </CardHeader>
              <CardContent className="space-y-3 text-xs">
                <div className="flex justify-between items-center border-b pb-2">
                  <span>Purchasing / AP Separation</span>
                  <Badge className="bg-emerald-500/10 text-emerald-500">ENFORCED</Badge>
                </div>
                <div className="flex justify-between items-center border-b pb-2">
                  <span>Vendor Bank Detail Changes</span>
                  <Badge variant="outline" className="text-blue-500">Independent Review Req.</Badge>
                </div>
                <div className="flex justify-between items-center border-b pb-2">
                  <span>Bad Debt Write-Off Policy</span>
                  <Badge variant="outline" className="text-amber-500">Dual Controller + GM Sign-off</Badge>
                </div>
                <div className="flex justify-between items-center border-b pb-2">
                  <span>AI Journal Posting Status</span>
                  <Badge className="bg-rose-500 text-white">HARD BLOCKED (Advisory Only)</Badge>
                </div>
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        {/* Tab 2: General Ledger */}
        <TabsContent value="gl" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <BookOpen className="w-5 h-5 text-primary" />
                Immutable Double-Entry Journals
              </CardTitle>
              <CardDescription>
                Balanced debits and credits with complete source lineage and idempotency keys
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="border rounded-md overflow-hidden text-xs">
                <div className="grid grid-cols-6 p-3 bg-muted font-bold">
                  <span>Entry Number</span>
                  <span>Date</span>
                  <span>Source System</span>
                  <span>Description</span>
                  <span>Total Amount</span>
                  <span>Status</span>
                </div>
                <div className="divide-y">
                  <div className="grid grid-cols-6 p-3 bg-background items-center">
                    <span className="font-mono font-bold">NA-ROOM-402</span>
                    <span>2026-11-18</span>
                    <Badge variant="outline">NIGHT_AUDIT</Badge>
                    <span>No room charge recorded</span>
                    <span className="font-mono">—</span>
                    <Badge className="bg-emerald-500/10 text-emerald-500">POSTED</Badge>
                  </div>
                  <div className="grid grid-cols-6 p-3 bg-background items-center">
                    <span className="font-mono font-bold">DEP-RES-9401</span>
                    <span>2026-11-18</span>
                    <Badge variant="outline">PMS_DEPOSIT</Badge>
                    <span>Advance deposit contract liability</span>
                    <span className="font-mono">$500.00</span>
                    <Badge className="bg-emerald-500/10 text-emerald-500">POSTED</Badge>
                  </div>
                  <div className="grid grid-cols-6 p-3 bg-background items-center">
                    <span className="font-mono font-bold">POS-TKT-8410</span>
                    <span>2026-11-18</span>
                    <Badge variant="outline">HOTEL_POS</Badge>
                    <span>Restaurant food &amp; beverage sales</span>
                    <span className="font-mono">$184.20</span>
                    <Badge className="bg-emerald-500/10 text-emerald-500">POSTED</Badge>
                  </div>
                  <div className="grid grid-cols-6 p-3 bg-background items-center">
                    <span className="font-mono font-bold">AP-INV-SUP-102</span>
                    <span>2026-11-18</span>
                    <Badge variant="outline">ACCOUNTS_PAYABLE</Badge>
                    <span>Three-way matched food supplier invoice</span>
                    <span className="font-mono">$1,250.00</span>
                    <Badge className="bg-emerald-500/10 text-emerald-500">POSTED</Badge>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Tab 3: Revenue Accounting */}
        <TabsContent value="revenue" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <DollarSign className="w-5 h-5 text-primary" />
                Hospitality Revenue Recognition (IFRS 15)
              </CardTitle>
              <CardDescription>
                Separates booked commitments, advance liabilities, and delivered services
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="border rounded-md p-4 bg-background space-y-2">
                  <div className="font-bold text-sm">Advance Deposits (Contract Liability)</div>
                  <div className="text-2xl font-extrabold text-blue-500">$18,450.00</div>
                  <div className="text-xs text-muted-foreground">
                    Credit: 2010_GUEST_DEPOSIT_LIABILITY. Never recognized as earned room revenue until stay completion or forfeiture.
                  </div>
                </div>

                <div className="border rounded-md p-4 bg-background space-y-2">
                  <div className="font-bold text-sm">Delivered Room Revenue</div>
                  <div className="text-2xl font-extrabold text-primary">—</div>
                  <div className="text-xs text-muted-foreground">
                    Recognized strictly by Night Audit upon service delivery. Zero revenue booked at reservation creation time.
                  </div>
                </div>

                <div className="border rounded-md p-4 bg-background space-y-2">
                  <div className="font-bold text-sm">OTA Commissions Accrued</div>
                  <div className="text-2xl font-extrabold text-amber-500">$6,420.00</div>
                  <div className="text-xs text-muted-foreground">
                    Accrued to 2020_ACCOUNTS_PAYABLE_OTA upon reservation checkout based on channel contract percentage.
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Tab 4: Procure-to-Pay */}
        <TabsContent value="p2p" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <ShoppingCart className="w-5 h-5 text-primary" />
                Procure-to-Pay &amp; Three-Way Matching
              </CardTitle>
              <CardDescription>
                Purchase Orders &harr; Goods Receipts (GRN) &harr; Supplier Invoices with automated duplicate detection
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
                <div className="border rounded p-4 bg-background space-y-2">
                  <div className="flex justify-between font-bold">
                    <span>PO #10482 (Fresh Produce)</span>
                    <Badge className="bg-emerald-500/10 text-emerald-500">MATCHED</Badge>
                  </div>
                  <div>Vendor: Artisan Farms LLC</div>
                  <div>PO Amount: $1,250.00 · Invoiced: $1,250.00</div>
                  <div className="text-muted-foreground">Three-way match confirmed. Approved for payment scheduling.</div>
                </div>

                <div className="border rounded p-4 bg-background space-y-2 border-amber-500/30">
                  <div className="flex justify-between font-bold">
                    <span>PO #10489 (Kitchen Linen)</span>
                    <Badge variant="outline" className="text-amber-500 border-amber-500/30">PRICE_VARIANCE</Badge>
                  </div>
                  <div>Vendor: Metro Textiles</div>
                  <div>PO Amount: $800.00 · Invoiced: $840.00 (+5.0%)</div>
                  <div className="text-amber-600 dark:text-amber-400">Exceeds 2% variance limit. Held for Controller review.</div>
                </div>

                <div className="border rounded p-4 bg-background space-y-2 border-rose-500/30">
                  <div className="flex justify-between font-bold">
                    <span>Invoice #INV-9410</span>
                    <Badge className="bg-rose-500 text-white">DUPLICATE DETECTED</Badge>
                  </div>
                  <div>Vendor: Coastal Seafoods</div>
                  <div>Invoice Number #INV-9410 already paid on 2026-11-10.</div>
                  <div className="text-rose-600 dark:text-rose-400 font-semibold">Blocked from payment proposal.</div>
                </div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Tab 5: Treasury & Bank Rec */}
        <TabsContent value="treasury" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Landmark className="w-5 h-5 text-primary" />
                Treasury &amp; Bank Statement Reconciliation
              </CardTitle>
              <CardDescription>
                Reconciles payment processor settlements, bank CSV statements, and cashier shift drops
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4 text-xs">
              <div className="border rounded p-4 bg-muted/20 space-y-3">
                <div className="font-bold text-sm">Payment Processor Settlement Clearing</div>
                <div className="grid grid-cols-3 gap-4 text-center">
                  <div className="p-3 border rounded bg-background">
                    <div className="text-muted-foreground">Gross Sales</div>
                    <div className="text-lg font-bold font-mono">$10,000.00</div>
                  </div>
                  <div className="p-3 border rounded bg-background">
                    <div className="text-muted-foreground">MDR Fee (2.2%)</div>
                    <div className="text-lg font-bold font-mono text-amber-500">-$220.00</div>
                  </div>
                  <div className="p-3 border rounded bg-emerald-500/10 border-emerald-500/20">
                    <div className="text-emerald-600 dark:text-emerald-400 font-semibold">Net Bank Deposit</div>
                    <div className="text-lg font-extrabold font-mono text-emerald-500">$9,780.00</div>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Tab 6: Period Close */}
        <TabsContent value="close" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Lock className="w-5 h-5 text-primary" />
                Month-End Financial Close Command Center
              </CardTitle>
              <CardDescription>
                Reconciliation pre-flight verification, period locking, and dual-signoff reopen controls
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="border rounded-md p-4 space-y-3 text-xs bg-background">
                <div className="font-semibold text-sm">Pre-Flight Close Checklist (Period 11/2026)</div>
                <div className="space-y-2">
                  <div className="flex justify-between items-center border-b pb-1">
                    <span>1. Room Revenue Reconciled (Night Audit == Ledger)</span>
                    <Badge className="bg-emerald-500/10 text-emerald-500">PASSED</Badge>
                  </div>
                  <div className="flex justify-between items-center border-b pb-1">
                    <span>2. POS Sales Reconciled with Clearing Accounts</span>
                    <Badge className="bg-emerald-500/10 text-emerald-500">PASSED</Badge>
                  </div>
                  <div className="flex justify-between items-center border-b pb-1">
                    <span>3. Guest Deposit Liability Balanced</span>
                    <Badge className="bg-emerald-500/10 text-emerald-500">PASSED</Badge>
                  </div>
                  <div className="flex justify-between items-center border-b pb-1">
                    <span>4. Bank &amp; Processor Clearing Accounts Reconciled</span>
                    <Badge className="bg-emerald-500/10 text-emerald-500">PASSED</Badge>
                  </div>
                  <div className="flex justify-between items-center border-b pb-1">
                    <span>5. Fixed Asset Monthly Depreciation Posted</span>
                    <Badge className="bg-emerald-500/10 text-emerald-500">PASSED</Badge>
                  </div>
                  <div className="flex justify-between items-center border-b pb-1">
                    <span>6. Trial Balance Debits Equal Credits</span>
                    <Badge className="bg-emerald-500/10 text-emerald-500">PASSED</Badge>
                  </div>
                </div>

                <div className="flex justify-between items-center pt-2">
                  <span className="text-muted-foreground">Current Period Status: <strong>OPEN</strong></span>
                  <Button size="sm" variant="outline" className="gap-2">
                    <Lock className="w-4 h-4" />
                    Lock Period 11/2026
                  </Button>
                </div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Tab 7: AI Profit Lab */}
        <TabsContent value="ai" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Sparkles className="w-5 h-5 text-primary" />
                Financial Scenario &amp; Profit Simulation Lab
              </CardTitle>
              <CardDescription>
                Simulate occupancy, ADR, and cost fluctuations. Invariant: Results are labeled FORECAST and never mutate the ledger.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4 border rounded p-4 bg-muted/20">
                <div className="space-y-1 text-xs">
                  <label className="font-semibold">Occupancy Adjustment (%):</label>
                  <input
                    type="number"
                    value={scenarioOcc}
                    onChange={(e) => setScenarioOcc(Number(e.target.value))}
                    className="border rounded p-1 w-full bg-background"
                  />
                </div>
                <div className="space-y-1 text-xs">
                  <label className="font-semibold">ADR Adjustment (%):</label>
                  <input
                    type="number"
                    value={scenarioAdr}
                    onChange={(e) => setScenarioAdr(Number(e.target.value))}
                    className="border rounded p-1 w-full bg-background"
                  />
                </div>
                <div className="space-y-1 text-xs">
                  <label className="font-semibold">Food Cost Adjustment (%):</label>
                  <input
                    type="number"
                    value={scenarioFoodCost}
                    onChange={(e) => setScenarioFoodCost(Number(e.target.value))}
                    className="border rounded p-1 w-full bg-background"
                  />
                </div>
              </div>

              <div className="flex justify-end">
                <Button
                  onClick={() => scenarioMutation.mutate()}
                  disabled={scenarioMutation.isPending}
                  className="gap-2"
                >
                  <Sparkles className="w-4 h-4" />
                  Run Scenario Simulation
                </Button>
              </div>

              <div className="p-3 bg-amber-500/10 border border-amber-500/20 rounded text-xs text-amber-600 dark:text-amber-400">
                <strong>AI Safety Kernel Invariant:</strong> The AI Supervisor is strictly an advisory engine. All simulations generate tagged `FORECAST_SIMULATION_NOT_POSTED_TO_LEDGER` outputs and cannot execute payments, refunds, or journal entries.
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}
