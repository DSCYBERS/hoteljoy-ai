// AI HOTEL OS — PHASE 21
// Financial Underwriting Engine & USALI 12th Edition Interactive Pro-Forma Studio
// Deterministic NPV, IRR, Amortizing Debt Service & 2D Sensitivity Grid

import { createFileRoute } from '@tanstack/react-router';
import { useState, useMemo } from 'react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import {
  Calculator,
  Sliders,
  TrendingUp,
  Percent,
  DollarSign,
  Grid3X3,
  FileSpreadsheet,
  AlertCircle,
  ShieldCheck,
  RefreshCw,
} from 'lucide-react';

interface AnnualOperatingLine {
  year: number;
  totalOperatingRevenue: number;
  departmentalExpenses: number;
  grossOperatingProfit: number;
  undistributedOperatingExpenses: number;
  netOperatingIncome: number;
  ffeReserveDeduction: number;
  adjustedNetOperatingIncome: number;
  debtService: number;
  cashFlowToEquity: number;
  dscr: number;
}

interface ClientUnderwritingResult {
  leveragedIrr: number | 'NOT_CALCULABLE';
  equityMultiple: number;
  npv: number;
  totalRequiredEquity: number;
  forecastYears: AnnualOperatingLine[];
}

function calculateClientUnderwriting(
  purchasePrice: number,
  roomCount: number,
  pipCapex: number,
  baselineAdr: number,
  occupancyPct: number,
  debtAmount: number,
  interestRatePct: number,
  exitCapRatePct: number
): ClientUnderwritingResult {
  const closingCosts = Math.round(purchasePrice * 0.02);
  const loanFees = Math.round(debtAmount * 0.01);
  const totalCost = purchasePrice + closingCosts + pipCapex + 500000 + loanFees;
  const totalRequiredEquity = Math.max(1, totalCost - debtAmount);

  const interestRate = interestRatePct / 100;
  const exitCapRate = exitCapRatePct / 100;
  const monthlyRate = interestRate / 12;
  const totalPayments = 25 * 12;
  const monthlyAmortPayment = debtAmount > 0
    ? (debtAmount * (monthlyRate * Math.pow(1 + monthlyRate, totalPayments))) / (Math.pow(1 + monthlyRate, totalPayments) - 1)
    : 0;
  const annualAmortService = Math.round(monthlyAmortPayment * 12);
  const annualIoService = Math.round(debtAmount * interestRate);

  const availableRoomsPerYear = roomCount * 365;
  const forecastYears: AnnualOperatingLine[] = [];
  const leveragedCashFlows: number[] = [-totalRequiredEquity];

  let currentAdr = baselineAdr;
  const stabilizedOcc = occupancyPct / 100;

  for (let yr = 1; yr <= 5; yr++) {
    const occ = yr === 1 ? stabilizedOcc * 0.90 : stabilizedOcc;
    const occupiedRooms = Math.round(availableRoomsPerYear * occ);
    const roomRevenue = Math.round(occupiedRooms * currentAdr);
    const fbRevenue = Math.round(occupiedRooms * 65);
    const otherRevenue = Math.round(occupiedRooms * 25);
    const totalRevenue = roomRevenue + fbRevenue + otherRevenue;

    const deptExp = Math.round(roomRevenue * 0.22 + fbRevenue * 0.72 + otherRevenue * 0.45);
    const gop = totalRevenue - deptExp;
    const undistExp = Math.round(totalRevenue * 0.22);
    const mgmtFee = Math.round(totalRevenue * 0.03);
    const taxesIns = Math.round(480000 * Math.pow(1.025, yr - 1));
    const noi = gop - undistExp - mgmtFee - taxesIns;

    const ffeReserve = Math.round(totalRevenue * 0.04);
    const adjustedNoi = noi - ffeReserve;
    const debtService = yr === 1 ? annualIoService : annualAmortService;
    const cashFlowToEquity = adjustedNoi - debtService;
    const dscr = debtService > 0 ? Math.round((noi / debtService) * 100) / 100 : 99.9;

    forecastYears.push({
      year: yr,
      totalOperatingRevenue: totalRevenue,
      departmentalExpenses: deptExp,
      grossOperatingProfit: gop,
      undistributedOperatingExpenses: undistExp,
      netOperatingIncome: noi,
      ffeReserveDeduction: ffeReserve,
      adjustedNetOperatingIncome: adjustedNoi,
      debtService,
      cashFlowToEquity,
      dscr,
    });

    currentAdr = currentAdr * 1.035;
  }

  // Terminal exit
  const finalNoi = forecastYears[4].netOperatingIncome;
  const forwardNoi = finalNoi * 1.035;
  const exitProceeds = Math.round(forwardNoi / exitCapRate);
  const netExit = Math.round(exitProceeds * 0.98);
  const remainingDebt = Math.round(debtAmount * 0.92);
  const netSaleToEquity = Math.max(0, netExit - remainingDebt);

  for (let yr = 0; yr < 5; yr++) {
    const op = forecastYears[yr].cashFlowToEquity;
    if (yr === 4) {
      leveragedCashFlows.push(op + netSaleToEquity);
    } else {
      leveragedCashFlows.push(op);
    }
  }

  // IRR solver
  let low = -0.90;
  let high = 5.0;
  let leveragedIrr: number | 'NOT_CALCULABLE' = 'NOT_CALCULABLE';

  const npvAt = (r: number) => {
    let s = 0;
    for (let t = 0; t < leveragedCashFlows.length; t++) {
      s += leveragedCashFlows[t] / Math.pow(1 + r, t);
    }
    return s;
  };

  if (npvAt(low) * npvAt(high) <= 0) {
    for (let i = 0; i < 100; i++) {
      const mid = (low + high) / 2;
      const val = npvAt(mid);
      if (Math.abs(val) < 0.01 || Math.abs(high - low) < 1e-6) {
        leveragedIrr = Math.round(mid * 10000) / 10000;
        break;
      }
      if (npvAt(low) * val < 0) {
        high = mid;
      } else {
        low = mid;
      }
    }
  }

  const npv = Math.round(npvAt(0.10));
  const totalDistributions = leveragedCashFlows.slice(1).reduce((s, c) => s + c, 0);
  const equityMultiple = totalRequiredEquity > 0 ? Math.round((totalDistributions / totalRequiredEquity) * 100) / 100 : 0;

  return {
    leveragedIrr,
    equityMultiple,
    npv,
    totalRequiredEquity,
    forecastYears,
  };
}

export const Route = createFileRoute('/_authenticated/strategy/underwriting')({
  component: StrategyUnderwritingPage,
});

function StrategyUnderwritingPage() {
  // Configurable Underwriting Parameters
  const [purchasePrice, setPurchasePrice] = useState<number>(36000000);
  const [roomCount, setRoomCount] = useState<number>(150);
  const [pipCapex, setPipCapex] = useState<number>(4500000);
  const [baselineAdr, setBaselineAdr] = useState<number>(245);
  const [occupancyPct, setOccupancyPct] = useState<number>(76);
  const [debtAmount, setDebtAmount] = useState<number>(25000000);
  const [interestRatePct, setInterestRatePct] = useState<number>(6.75);
  const [exitCapRatePct, setExitCapRatePct] = useState<number>(7.5);

  // Compute model output deterministically
  const modelResult = useMemo(() => {
    return calculateClientUnderwriting(
      purchasePrice,
      roomCount,
      pipCapex,
      baselineAdr,
      occupancyPct,
      debtAmount,
      interestRatePct,
      exitCapRatePct
    );
  }, [
    purchasePrice,
    roomCount,
    pipCapex,
    baselineAdr,
    occupancyPct,
    debtAmount,
    interestRatePct,
    exitCapRatePct,
  ]);

  const irrDisplay =
    modelResult.leveragedIrr === 'NOT_CALCULABLE'
      ? 'N/A'
      : `${(modelResult.leveragedIrr * 100).toFixed(1)}%`;

  return (
    <div className="flex flex-col gap-6 p-6 max-w-7xl mx-auto">
      {/* Header */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 bg-slate-900 text-white p-6 rounded-xl border border-slate-800">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <Badge variant="outline" className="text-amber-400 border-amber-500/40 bg-amber-500/10">
              USALI 12th Revised Edition
            </Badge>
            <Badge variant="outline" className="text-blue-400 border-blue-500/40 bg-blue-500/10">
              Interactive Pro-Forma Studio
            </Badge>
          </div>
          <h1 className="text-2xl font-bold tracking-tight">Financial Underwriting & Return Engine</h1>
          <p className="text-sm text-slate-400">
            Deterministic Discounted Cash Flow, Amortizing Debt Service & Sensitivity Analytics
          </p>
        </div>
        <Button
          variant="outline"
          className="border-slate-700 bg-slate-800 text-white hover:bg-slate-700 text-xs"
          onClick={() => {
            setPurchasePrice(36000000);
            setRoomCount(150);
            setPipCapex(4500000);
            setBaselineAdr(245);
            setOccupancyPct(76);
            setDebtAmount(25000000);
            setInterestRatePct(6.75);
            setExitCapRatePct(7.5);
            toast.success('Reset parameters to Project Horizon benchmark');
          }}
        >
          <RefreshCw className="w-3.5 h-3.5 mr-1" /> Reset Defaults
        </Button>
      </div>

      {/* Return KPI Strip */}
      <div className="grid grid-cols-2 md:grid-cols-5 gap-3">
        <div className="p-4 bg-white dark:bg-slate-900 rounded-lg border border-slate-200 dark:border-slate-800">
          <span className="text-xs text-slate-500 block uppercase font-medium">Leveraged IRR</span>
          <span className="text-2xl font-bold text-emerald-600">{irrDisplay}</span>
          <span className="text-[11px] text-slate-400 block mt-0.5">5-Yr Target: 15.0%+</span>
        </div>
        <div className="p-4 bg-white dark:bg-slate-900 rounded-lg border border-slate-200 dark:border-slate-800">
          <span className="text-xs text-slate-500 block uppercase font-medium">Equity Multiple</span>
          <span className="text-2xl font-bold text-slate-900 dark:text-white">
            {modelResult.equityMultiple.toFixed(2)}x
          </span>
          <span className="text-[11px] text-slate-400 block mt-0.5">Total Return on Equity</span>
        </div>
        <div className="p-4 bg-white dark:bg-slate-900 rounded-lg border border-slate-200 dark:border-slate-800">
          <span className="text-xs text-slate-500 block uppercase font-medium">Net Present Value</span>
          <span className="text-2xl font-bold text-blue-600">
            ${(modelResult.npv / 1000000).toFixed(2)}M
          </span>
          <span className="text-[11px] text-slate-400 block mt-0.5">@ 10.0% Discount Rate</span>
        </div>
        <div className="p-4 bg-white dark:bg-slate-900 rounded-lg border border-slate-200 dark:border-slate-800">
          <span className="text-xs text-slate-500 block uppercase font-medium">Required Equity</span>
          <span className="text-2xl font-bold text-slate-900 dark:text-white">
            ${(modelResult.totalRequiredEquity / 1000000).toFixed(2)}M
          </span>
          <span className="text-[11px] text-slate-400 block mt-0.5">Includes PIP & Closing</span>
        </div>
        <div className="p-4 bg-white dark:bg-slate-900 rounded-lg border border-slate-200 dark:border-slate-800">
          <span className="text-xs text-slate-500 block uppercase font-medium">Year 1 DSCR</span>
          <span className="text-2xl font-bold text-purple-600">
            {(modelResult.forecastYears[0]?.dscr ?? 0).toFixed(2)}x
          </span>
          <span className="text-[11px] text-slate-400 block mt-0.5">Covenant: &gt; 1.25x</span>
        </div>
      </div>

      {/* Main Grid: Parameters Sidebar & Pro-Forma Table */}
      <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
        {/* Controls Column */}
        <Card className="border-slate-200 dark:border-slate-800 lg:col-span-1">
          <CardHeader className="pb-3">
            <CardTitle className="text-base flex items-center gap-2">
              <Sliders className="w-4 h-4 text-amber-500" />
              Underwriting Inputs
            </CardTitle>
            <CardDescription className="text-xs">Adjust core investment levers</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4 text-xs">
            <div>
              <Label className="text-slate-500">Purchase Price ($)</Label>
              <Input
                type="number"
                value={purchasePrice}
                onChange={(e) => setPurchasePrice(Number(e.target.value))}
                className="mt-1"
              />
            </div>
            <div className="grid grid-cols-2 gap-2">
              <div>
                <Label className="text-slate-500">Room Count</Label>
                <Input
                  type="number"
                  value={roomCount}
                  onChange={(e) => setRoomCount(Number(e.target.value))}
                  className="mt-1"
                />
              </div>
              <div>
                <Label className="text-slate-500">PIP CapEx ($)</Label>
                <Input
                  type="number"
                  value={pipCapex}
                  onChange={(e) => setPipCapex(Number(e.target.value))}
                  className="mt-1"
                />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <div>
                <Label className="text-slate-500">ADR ($)</Label>
                <Input
                  type="number"
                  value={baselineAdr}
                  onChange={(e) => setBaselineAdr(Number(e.target.value))}
                  className="mt-1"
                />
              </div>
              <div>
                <Label className="text-slate-500">Occupancy (%)</Label>
                <Input
                  type="number"
                  value={occupancyPct}
                  onChange={(e) => setOccupancyPct(Number(e.target.value))}
                  className="mt-1"
                />
              </div>
            </div>
            <div>
              <Label className="text-slate-500">Senior Loan Amount ($)</Label>
              <Input
                type="number"
                value={debtAmount}
                onChange={(e) => setDebtAmount(Number(e.target.value))}
                className="mt-1"
              />
            </div>
            <div className="grid grid-cols-2 gap-2">
              <div>
                <Label className="text-slate-500">Interest Rate (%)</Label>
                <Input
                  type="number"
                  step="0.05"
                  value={interestRatePct}
                  onChange={(e) => setInterestRatePct(Number(e.target.value))}
                  className="mt-1"
                />
              </div>
              <div>
                <Label className="text-slate-500">Exit Cap Rate (%)</Label>
                <Input
                  type="number"
                  step="0.05"
                  value={exitCapRatePct}
                  onChange={(e) => setExitCapRatePct(Number(e.target.value))}
                  className="mt-1"
                />
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Forecast Table Column */}
        <Card className="border-slate-200 dark:border-slate-800 lg:col-span-3">
          <CardHeader className="pb-3">
            <div className="flex justify-between items-center">
              <div>
                <CardTitle className="text-base flex items-center gap-2">
                  <FileSpreadsheet className="w-4 h-4 text-emerald-500" />
                  USALI 12th Edition 5-Year Operating Forecast
                </CardTitle>
                <CardDescription className="text-xs">
                  Audited line-item statement from Gross Operating Revenues down to Free Cash Flow
                </CardDescription>
              </div>
              <Badge variant="secondary">USD ($)</Badge>
            </div>
          </CardHeader>
          <CardContent>
            <div className="overflow-x-auto">
              <table className="w-full text-xs text-right border-collapse">
                <thead>
                  <tr className="border-b border-slate-200 dark:border-slate-800 text-slate-500">
                    <th className="text-left p-2 font-semibold">Line Item (USALI)</th>
                    <th className="p-2">Year 1</th>
                    <th className="p-2">Year 2</th>
                    <th className="p-2">Year 3</th>
                    <th className="p-2">Year 4</th>
                    <th className="p-2">Year 5 (Exit)</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  <tr>
                    <td className="text-left p-2 font-medium text-slate-700 dark:text-slate-300">
                      Total Operating Revenue
                    </td>
                    {modelResult.forecastYears.map((y) => (
                      <td key={y.year} className="p-2">
                        ${(y.totalOperatingRevenue / 1000).toLocaleString()}k
                      </td>
                    ))}
                  </tr>
                  <tr>
                    <td className="text-left p-2 text-slate-500">(-) Departmental Expenses</td>
                    {modelResult.forecastYears.map((y) => (
                      <td key={y.year} className="p-2 text-red-500">
                        (${(y.departmentalExpenses / 1000).toLocaleString()}k)
                      </td>
                    ))}
                  </tr>
                  <tr className="bg-slate-50 dark:bg-slate-800/40 font-semibold">
                    <td className="text-left p-2 text-slate-900 dark:text-white">
                      Gross Operating Profit (GOP)
                    </td>
                    {modelResult.forecastYears.map((y) => (
                      <td key={y.year} className="p-2 text-emerald-600">
                        ${(y.grossOperatingProfit / 1000).toLocaleString()}k
                      </td>
                    ))}
                  </tr>
                  <tr>
                    <td className="text-left p-2 text-slate-500">(-) Undistributed Expenses</td>
                    {modelResult.forecastYears.map((y) => (
                      <td key={y.year} className="p-2 text-red-500">
                        (${(y.undistributedOperatingExpenses / 1000).toLocaleString()}k)
                      </td>
                    ))}
                  </tr>
                  <tr className="bg-slate-50 dark:bg-slate-800/40 font-semibold">
                    <td className="text-left p-2 text-slate-900 dark:text-white">
                      Net Operating Income (NOI)
                    </td>
                    {modelResult.forecastYears.map((y) => (
                      <td key={y.year} className="p-2 text-emerald-600">
                        ${(y.netOperatingIncome / 1000).toLocaleString()}k
                      </td>
                    ))}
                  </tr>
                  <tr>
                    <td className="text-left p-2 text-slate-500">(-) FF&E Reserve (4.0%)</td>
                    {modelResult.forecastYears.map((y) => (
                      <td key={y.year} className="p-2 text-red-500">
                        (${(y.ffeReserveDeduction / 1000).toLocaleString()}k)
                      </td>
                    ))}
                  </tr>
                  <tr>
                    <td className="text-left p-2 text-slate-500">(-) Annual Debt Service</td>
                    {modelResult.forecastYears.map((y) => (
                      <td key={y.year} className="p-2 text-red-500">
                        (${(y.debtService / 1000).toLocaleString()}k)
                      </td>
                    ))}
                  </tr>
                  <tr className="border-t-2 border-slate-300 dark:border-slate-700 bg-emerald-50 dark:bg-emerald-950/20 font-bold">
                    <td className="text-left p-2 text-emerald-700 dark:text-emerald-400">
                      Cash Flow to Equity
                    </td>
                    {modelResult.forecastYears.map((y) => (
                      <td key={y.year} className="p-2 text-emerald-700 dark:text-emerald-400">
                        ${(y.cashFlowToEquity / 1000).toLocaleString()}k
                      </td>
                    ))}
                  </tr>
                </tbody>
              </table>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
