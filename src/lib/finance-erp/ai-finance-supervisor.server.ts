export interface FinancialAnomalySignal {
  id: string;
  propertyId: string;
  signalType: 'POTENTIAL_DUPLICATE_INVOICE' | 'SPLIT_PURCHASE_ORDER' | 'UNUSUAL_PERIOD_END_ADJUSTMENT' | 'HIGH_REFUND_FREQUENCY';
  severity: 'LOW' | 'MEDIUM' | 'HIGH';
  description: string;
  sourceReference: string;
  detectedAt: string;
}

export interface CashFlowForecast {
  propertyId: string;
  forecastHorizonDays: number;
  currentCashMinor: number;
  projectedInflowsMinor: number;
  projectedOutflowsMinor: number;
  netProjectedCashMinor: number;
  workingCapitalStatus: 'HEALTHY' | 'TIGHT' | 'DEFICIT';
}

export interface ScenarioSimulationResult {
  scenarioName: string;
  occupancyAdjustmentPct: number;
  adrAdjustmentPct: number;
  foodCostAdjustmentPct: number;
  simulatedGrossRevenueMinor: number;
  simulatedGopMinor: number;
  simulatedGopMarginPct: number;
  auditTag: 'FORECAST_SIMULATION_NOT_POSTED_TO_LEDGER'; // Invariant guarantee
}

const anomalySignals: FinancialAnomalySignal[] = [];

export function resetAIFinanceSupervisor(): void {
  anomalySignals.length = 0;
}

/**
 * AI Safety Gate: Rejects any attempt by AI models to execute financial mutations.
 * Invariant: AI models are strictly advisory.
 */
export function assertAIFinancialSafety(action: string): void {
  const lower = action.toLowerCase();
  if (
    lower.includes('post_journal') ||
    lower.includes('post_entry') ||
    lower.includes('release_payment') ||
    lower.includes('transfer_funds') ||
    lower.includes('issue_refund') ||
    lower.includes('unlock_period') ||
    lower.includes('modify_tax') ||
    lower.includes('modify_bank_account') ||
    lower.includes('write_off')
  ) {
    throw new Error('SECURITY_ALERT_AI_FINANCIAL_MUTATION_PROHIBITED: AI models are strictly prohibited from posting journals, transferring funds, releasing payments, or unlocking accounting periods');
  }
}

/**
 * Detects financial anomalies (e.g. split purchase orders to evade approval threshold).
 */
export function analyzePurchaseOrderAnomalies(params: {
  propertyId: string;
  recentOrders: Array<{ id: string; requesterId: string; amountMinor: number; poDate: string }>;
}): FinancialAnomalySignal[] {
  const newSignals: FinancialAnomalySignal[] = [];

  // Group by requester and date to detect multiple POs just below the $1,000 (100,000 minor) threshold
  const grouped = new Map<string, number[]>();
  for (const po of params.recentOrders) {
    const key = `${po.requesterId}:${po.poDate}`;
    const list = grouped.get(key) || [];
    list.push(po.amountMinor);
    grouped.set(key, list);
  }

  for (const [key, amounts] of grouped.entries()) {
    if (amounts.length >= 2 && amounts.every(a => a >= 80000 && a < 100000)) {
      const [requesterId, date] = key.split(':');
      const sig: FinancialAnomalySignal = {
        id: `sig-split-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
        propertyId: params.propertyId,
        signalType: 'SPLIT_PURCHASE_ORDER',
        severity: 'HIGH',
        description: `Potential split purchase orders detected for requester ${requesterId} on ${date}: ${amounts.length} orders clustered just below $1,000 threshold`,
        sourceReference: `Requester ${requesterId}`,
        detectedAt: new Date().toISOString(),
      };
      newSignals.push(sig);
      anomalySignals.push(sig);
    }
  }

  return newSignals;
}

export function listAnomalySignals(propertyId?: string): FinancialAnomalySignal[] {
  if (!propertyId) return [...anomalySignals];
  return anomalySignals.filter(s => s.propertyId === propertyId);
}

/**
 * Forecasts Cash Flow over 30/60/90 days based on confirmed operational data.
 */
export function forecastCashFlow(params: {
  propertyId: string;
  horizonDays: number;
  currentCashMinor: number;
  confirmedReservationsRevenueMinor: number;
  agedReceivablesRecoverableMinor: number;
  scheduledPayablesMinor: number;
  payrollAndFixedCostMinor: number;
}): CashFlowForecast {
  const projectedInflowsMinor = params.confirmedReservationsRevenueMinor + params.agedReceivablesRecoverableMinor;
  const projectedOutflowsMinor = params.scheduledPayablesMinor + params.payrollAndFixedCostMinor;
  const netProjectedCashMinor = params.currentCashMinor + projectedInflowsMinor - projectedOutflowsMinor;

  let workingCapitalStatus: CashFlowForecast['workingCapitalStatus'] = 'HEALTHY';
  if (netProjectedCashMinor < 0) workingCapitalStatus = 'DEFICIT';
  else if (netProjectedCashMinor < params.currentCashMinor * 0.5) workingCapitalStatus = 'TIGHT';

  return {
    propertyId: params.propertyId,
    forecastHorizonDays: params.horizonDays,
    currentCashMinor: params.currentCashMinor,
    projectedInflowsMinor,
    projectedOutflowsMinor,
    netProjectedCashMinor,
    workingCapitalStatus,
  };
}

/**
 * Simulates Financial Scenarios in the Scenario Lab.
 * Guaranteed to NEVER mutate ledger accounts.
 */
export function runFinancialScenarioSimulation(params: {
  scenarioName: string;
  baselineRevenueMinor: number;
  baselineCostMinor: number;
  occupancyAdjustmentPct: number;
  adrAdjustmentPct: number;
  foodCostAdjustmentPct: number;
}): ScenarioSimulationResult {
  const revenueMultiplier = (1 + params.occupancyAdjustmentPct / 100) * (1 + params.adrAdjustmentPct / 100);
  const costMultiplier = (1 + params.foodCostAdjustmentPct / 100);

  const simulatedGrossRevenueMinor = Math.round(params.baselineRevenueMinor * revenueMultiplier);
  const simulatedCostMinor = Math.round(params.baselineCostMinor * costMultiplier);
  const simulatedGopMinor = simulatedGrossRevenueMinor - simulatedCostMinor;
  const simulatedGopMarginPct = simulatedGrossRevenueMinor > 0
    ? Number(((simulatedGopMinor / simulatedGrossRevenueMinor) * 100).toFixed(2))
    : 0;

  return {
    scenarioName: params.scenarioName,
    occupancyAdjustmentPct: params.occupancyAdjustmentPct,
    adrAdjustmentPct: params.adrAdjustmentPct,
    foodCostAdjustmentPct: params.foodCostAdjustmentPct,
    simulatedGrossRevenueMinor,
    simulatedGopMinor,
    simulatedGopMarginPct,
    auditTag: 'FORECAST_SIMULATION_NOT_POSTED_TO_LEDGER',
  };
}
