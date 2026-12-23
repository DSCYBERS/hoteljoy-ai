// AI HOTEL OS — PHASE 11 V2
// Typed Server Functions for Institutional-Grade Hotel Finance & Autonomous CFO Intelligence

import { createServerFn } from '@tanstack/react-start';
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { z } from 'zod';
import {
  policyAsCodeRegistry,
  continuousReconciliationEngine,
  thirteenWeekCashForecastEngine,
  revenueLeakageRadar,
  capitalInvestmentStudio,
  contractCommitmentRegister,
  debtCovenantMonitor,
  ownerReportingEngine,
  aiCfoOrchestrator
} from './finance-v2';

// 1. Policy-as-Code
export const getAccountingPoliciesFn = createServerFn({ method: 'GET' })
  .middleware([requireSupabaseAuth])
  .validator((input: { tenantId: string; category?: any }) => input)
  .handler(async ({ data }) => {
    return policyAsCodeRegistry.getPolicies(data.tenantId, data.category);
  });

export const evaluateCapitalizationPolicyFn = createServerFn({ method: 'POST' })
  .middleware([requireSupabaseAuth])
  .validator((input: { tenantId: string; itemCostCents: number; asOfDate?: string }) => input)
  .handler(async ({ data }) => {
    return policyAsCodeRegistry.evaluateCapitalization(data.tenantId, data.itemCostCents, data.asOfDate);
  });

// 2. Continuous Reconciliation
export const getReconciliationSnapshotsFn = createServerFn({ method: 'GET' })
  .middleware([requireSupabaseAuth])
  .validator((input: { tenantId: string; propertyId: string }) => input)
  .handler(async ({ data }) => {
    return continuousReconciliationEngine.getSnapshots(data.tenantId, data.propertyId);
  });

export const getReconciliationCasesFn = createServerFn({ method: 'GET' })
  .middleware([requireSupabaseAuth])
  .validator((input: { tenantId: string; propertyId: string; status?: any }) => input)
  .handler(async ({ data }) => {
    return continuousReconciliationEngine.getCases(data.tenantId, data.propertyId, data.status);
  });

export const proposeResolutionFn = createServerFn({ method: 'POST' })
  .middleware([requireSupabaseAuth])
  .validator((input: {
    caseId: string;
    debitAccount: string;
    creditAccount: string;
    amountCents: number;
    description: string;
    author: string;
  }) => input)
  .handler(async ({ data }) => {
    return continuousReconciliationEngine.proposeResolution(data.caseId, data);
  });

// 3. 13-Week Cash Forecast
export const get13WeekCashForecastFn = createServerFn({ method: 'GET' })
  .middleware([requireSupabaseAuth])
  .validator((input: { forecastId: string }) => input)
  .handler(async ({ data }) => {
    return thirteenWeekCashForecastEngine.getForecast(data.forecastId);
  });

export const computeWorkingCapitalFn = createServerFn({ method: 'POST' })
  .middleware([requireSupabaseAuth])
  .validator((input: Parameters<typeof thirteenWeekCashForecastEngine.computeWorkingCapital>[0]) => input)
  .handler(async ({ data }) => {
    return thirteenWeekCashForecastEngine.computeWorkingCapital(data);
  });

// 4. Revenue Leakage Radar
export const getRevenueLeakageFindingsFn = createServerFn({ method: 'GET' })
  .middleware([requireSupabaseAuth])
  .validator((input: { tenantId: string; propertyId: string; status?: any }) => input)
  .handler(async ({ data }) => {
    return revenueLeakageRadar.getFindings(data.tenantId, data.propertyId, data.status);
  });

export const resolveLeakageFindingFn = createServerFn({ method: 'POST' })
  .middleware([requireSupabaseAuth])
  .validator((input: { findingId: string; resolutionAction: 'RECOVERED' | 'DISMISSED' }) => input)
  .handler(async ({ data }) => {
    return revenueLeakageRadar.resolveFinding(data.findingId, data.resolutionAction);
  });

// 5. Capital Investment Studio
export const getCapitalProjectsFn = createServerFn({ method: 'GET' })
  .middleware([requireSupabaseAuth])
  .validator((input: { tenantId: string; propertyId: string }) => input)
  .handler(async ({ data }) => {
    return capitalInvestmentStudio.getProjects(data.tenantId, data.propertyId);
  });

export const registerCapitalProjectFn = createServerFn({ method: 'POST' })
  .middleware([requireSupabaseAuth])
  .validator((input: {
    tenantId: string;
    propertyId: string;
    projectName: string;
    category: any;
    initialOutlayCents: number;
    discountRateBps?: number;
    expectedUsefulLifeYears: number;
    annualCashFlowsCents: number[];
    terminalSalvageValueCents?: number;
  }) => input)
  .handler(async ({ data }) => {
    return capitalInvestmentStudio.registerProject(data.tenantId, data.propertyId, data);
  });

// 6. Contract Commitments
export const getContractCommitmentsFn = createServerFn({ method: 'GET' })
  .middleware([requireSupabaseAuth])
  .validator((input: { tenantId: string; propertyId: string }) => input)
  .handler(async ({ data }) => {
    return contractCommitmentRegister.getCommitments(data.tenantId, data.propertyId);
  });

// 7. Debt & Covenants
export const getDebtAgreementsFn = createServerFn({ method: 'GET' })
  .middleware([requireSupabaseAuth])
  .validator((input: { tenantId: string; propertyId: string }) => input)
  .handler(async ({ data }) => {
    return debtCovenantMonitor.getAgreements(data.tenantId, data.propertyId);
  });

export const evaluateDebtCovenantsFn = createServerFn({ method: 'POST' })
  .middleware([requireSupabaseAuth])
  .validator((input: {
    agreementId: string;
    actualNoiCents: number;
    appraisedPropertyValueCents: number;
    evaluationDate?: string;
  }) => input)
  .handler(async ({ data }) => {
    return debtCovenantMonitor.evaluateCovenants(data.agreementId, data);
  });

// 8. Owner Reporting
export const getOwnerReportPackageFn = createServerFn({ method: 'GET' })
  .middleware([requireSupabaseAuth])
  .validator((input: { reportId: string }) => input)
  .handler(async ({ data }) => {
    return ownerReportingEngine.getPackage(data.reportId);
  });

export const verifyReportEvidenceHashFn = createServerFn({ method: 'POST' })
  .middleware([requireSupabaseAuth])
  .validator((input: { reportId: string }) => input)
  .handler(async ({ data }) => {
    return ownerReportingEngine.verifyEvidenceHash(data.reportId);
  });

// 9. Governed AI CFO
export const runCfoSimulationFn = createServerFn({ method: 'POST' })
  .middleware([requireSupabaseAuth])
  .validator((input: {
    tenantId: string;
    propertyId: string;
    scenarioName: string;
    baselineRevenueCents: number;
    baselineGopCents: number;
    baselineEndingCashCents: number;
    assumptions: any;
  }) => input)
  .handler(async ({ data }) => {
    return aiCfoOrchestrator.runScenarioSimulation(data.tenantId, data.propertyId, data);
  });

export const executeFinancialActionFn = createServerFn({ method: 'POST' })
  .middleware([requireSupabaseAuth])
  .validator((input: {
    actorRole: 'AI_ADVISORY' | 'AI_AGENT' | 'HUMAN_CONTROLLER' | 'HUMAN_CFO';
    actionType: 'POST_JOURNAL' | 'TRANSFER_FUNDS' | 'RELEASE_PAYMENT' | 'UNLOCK_PERIOD' | 'MUTATE_POLICY';
    payload: Record<string, any>;
  }) => input)
  .handler(async ({ data }) => {
    return aiCfoOrchestrator.executeFinancialAction(data.actorRole, data.actionType, data.payload);
  });
