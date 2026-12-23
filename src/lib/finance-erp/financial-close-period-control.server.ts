import { FiscalPeriod, registerFiscalPeriod, getFiscalPeriod } from './general-ledger-engine.server';

export interface FinancialCloseChecklist {
  periodId: string;
  roomRevenueReconciled: boolean;
  posRevenueReconciled: boolean;
  depositLiabilityReconciled: boolean;
  bankClearingReconciled: boolean;
  apAgingReviewed: boolean;
  arAgingReviewed: boolean;
  depreciationPosted: boolean;
  trialBalanceBalanced: boolean;
  allChecksPassed: boolean;
}

const closeChecklists = new Map<string, FinancialCloseChecklist>();

export function resetFinancialCloseEngine(): void {
  closeChecklists.clear();
}

/**
 * Runs the Month-End Financial Close Pre-Flight Verification Checklist.
 */
export function runClosePreFlightChecklist(params: {
  periodId: string;
  roomRevenueReconciled: boolean;
  posRevenueReconciled: boolean;
  depositLiabilityReconciled: boolean;
  bankClearingReconciled: boolean;
  apAgingReviewed: boolean;
  arAgingReviewed: boolean;
  depreciationPosted: boolean;
  trialBalanceBalanced: boolean;
}): FinancialCloseChecklist {
  const allChecksPassed =
    params.roomRevenueReconciled &&
    params.posRevenueReconciled &&
    params.depositLiabilityReconciled &&
    params.bankClearingReconciled &&
    params.apAgingReviewed &&
    params.arAgingReviewed &&
    params.depreciationPosted &&
    params.trialBalanceBalanced;

  const checklist: FinancialCloseChecklist = {
    ...params,
    allChecksPassed,
  };

  closeChecklists.set(params.periodId, checklist);
  return checklist;
}

/**
 * Locks the fiscal period into HARD_CLOSED status after Controller approval.
 */
export function lockFiscalPeriod(params: {
  periodId: string;
  controllerId: string;
}): FiscalPeriod {
  const period = getFiscalPeriod(params.periodId);
  if (!period) throw new Error(`Fiscal period ${params.periodId} not found`);

  const checklist = closeChecklists.get(params.periodId);
  if (!checklist || !checklist.allChecksPassed) {
    throw new Error('CLOSE_PRECHECK_FAILED: Cannot hard close period before all pre-flight reconciliation checks pass');
  }

  period.status = 'HARD_CLOSED';
  period.closedAt = new Date().toISOString();
  period.closedBy = params.controllerId;
  return period;
}

/**
 * Authorizes reopening of a locked fiscal period.
 * Enforces DUAL SIGN-OFF: Requires both Financial Controller and General Manager.
 */
export function authorizePeriodReopen(params: {
  periodId: string;
  controllerId: string;
  generalManagerId: string;
  reopenReason: string;
}): FiscalPeriod {
  if (!params.controllerId || !params.generalManagerId) {
    throw new Error('DUAL_APPROVAL_REQUIRED: Reopening a locked period requires both Controller and General Manager approval');
  }

  if (params.controllerId === params.generalManagerId) {
    throw new Error('SEGREGATION_OF_DUTIES_VIOLATION: Controller and GM must be distinct individuals');
  }

  const period = getFiscalPeriod(params.periodId);
  if (!period) throw new Error(`Fiscal period ${params.periodId} not found`);

  period.status = 'REOPEN_APPROVED';
  return period;
}
