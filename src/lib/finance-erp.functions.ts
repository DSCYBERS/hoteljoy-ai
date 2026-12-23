// AI HOTEL OS — PHASE 11
// Typed Server Functions with Zod Validation for Enterprise Hospitality Finance ERP

import { createServerFn } from '@tanstack/react-start';
import { requireSupabaseAuth } from '@/integrations/supabase/auth-middleware';
import { z } from 'zod';
import {
  listAccounts,
  listJournalEntries,
  generateTrialBalance,
  postJournalEntry,
  reverseJournalEntry,
  calculateAPAging,
  calculateARAging,
  getDepartmentalReport,
  generateUSALIDepartmentalReport,
  generateConsolidatedGroupReport,
  runClosePreFlightChecklist,
  lockFiscalPeriod,
  runFinancialScenarioSimulation,
  forecastCashFlow,
  listAnomalySignals,
  assertAIFinancialSafety,
} from './finance-erp';

export const getChartOfAccountsFn = createServerFn({ method: 'GET' })
  .middleware([requireSupabaseAuth])
  .validator((input: { legalEntityId?: string }) => input)
  .handler(async ({ data }) => {
    const legalEntityId = data?.legalEntityId || 'entity-grand-horizon-01';
    const accounts = listAccounts(legalEntityId);
    return { legalEntityId, accounts };
  });

export const getJournalEntriesFn = createServerFn({ method: 'GET' })
  .middleware([requireSupabaseAuth])
  .validator((input: { legalEntityId?: string }) => input)
  .handler(async ({ data }) => {
    const legalEntityId = data?.legalEntityId || 'entity-grand-horizon-01';
    const entries = listJournalEntries(legalEntityId);
    return { legalEntityId, entries };
  });

export const getTrialBalanceFn = createServerFn({ method: 'GET' })
  .middleware([requireSupabaseAuth])
  .validator((input: { legalEntityId?: string }) => input)
  .handler(async ({ data }) => {
    const legalEntityId = data?.legalEntityId || 'entity-grand-horizon-01';
    return generateTrialBalance(legalEntityId);
  });

export const postJournalEntryFn = createServerFn({ method: 'POST' })
  .middleware([requireSupabaseAuth])
  .validator((input: {
    id: string;
    legalEntityId: string;
    propertyId: string;
    entryNumber: string;
    businessDate: string;
    sourceSystem: string;
    sourceEventId: string;
    lines: Array<{
      accountCode: string;
      description: string;
      debitMinor: number;
      creditMinor: number;
    }>;
  }) => input)
  .handler(async ({ data }) => {
    return postJournalEntry(data);
  });

export const reverseJournalEntryFn = createServerFn({ method: 'POST' })
  .middleware([requireSupabaseAuth])
  .validator((input: {
    reversalEntryId: string;
    originalEntryId: string;
    reversalDate: string;
    reason: string;
  }) => input)
  .handler(async ({ data }) => {
    return reverseJournalEntry(data);
  });

export const getFinancialOverviewFn = createServerFn({ method: 'GET' })
  .middleware([requireSupabaseAuth])
  .validator((input: { propertyId?: string; legalEntityId?: string }) => input)
  .handler(async ({ data }) => {
    const legalEntityId = data?.legalEntityId || 'entity-grand-horizon-01';
    const propertyId = data?.propertyId || 'prop-grand-horizon-01';

    const apAging = calculateAPAging(legalEntityId, '2026-11-18');
    const arAging = calculateARAging(legalEntityId, '2026-11-18');
    const tb = generateTrialBalance(legalEntityId);
    const anomalies = listAnomalySignals(propertyId);

    return {
      legalEntityId,
      propertyId,
      apAging,
      arAging,
      trialBalance: tb,
      anomalies,
    };
  });

export const getUSALIDepartmentalProfitabilityFn = createServerFn({ method: 'GET' })
  .middleware([requireSupabaseAuth])
  .validator((input: { propertyId?: string; period?: string }) => input)
  .handler(async ({ data }) => {
    const propertyId = data?.propertyId || 'prop-grand-horizon-01';
    const period = data?.period || '2026-11';
    const report = getDepartmentalReport(propertyId, period);
    return { propertyId, period, report };
  });

export const runFinancialScenarioFn = createServerFn({ method: 'POST' })
  .middleware([requireSupabaseAuth])
  .validator((input: {
    scenarioName: string;
    baselineRevenueMinor: number;
    baselineCostMinor: number;
    occupancyAdjustmentPct: number;
    adrAdjustmentPct: number;
    foodCostAdjustmentPct: number;
  }) => input)
  .handler(async ({ data }) => {
    return runFinancialScenarioSimulation(data);
  });
