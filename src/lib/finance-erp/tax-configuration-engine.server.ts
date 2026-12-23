export interface TaxJurisdictionPolicy {
  id: string;
  country: string;
  jurisdictionCode: string;
  effectiveFrom: string;
  effectiveTo?: string;
  roomSlabThresholdInr?: number; // e.g. 7500 INR
  standardRoomRatePct: number; // e.g. 18%
  budgetRoomRatePct: number; // e.g. 12%
  restaurantFoodRatePct: number; // e.g. 5%
  luxuryRestaurantFoodRatePct: number; // e.g. 18%
}

export interface TaxDeterminationResult {
  sacCode: string;
  taxableAmountMinor: number;
  cgstRatePct: number;
  cgstAmountMinor: number;
  sgstRatePct: number;
  sgstAmountMinor: number;
  igstRatePct: number;
  igstAmountMinor: number;
  totalTaxAmountMinor: number;
}

const taxPolicies = new Map<string, TaxJurisdictionPolicy>();

export function resetTaxConfigurationEngine(): void {
  taxPolicies.clear();
}

export function registerTaxPolicy(policy: TaxJurisdictionPolicy): TaxJurisdictionPolicy {
  taxPolicies.set(policy.id, policy);
  return policy;
}

/**
 * Evaluates India GST tax slabs for hospitality services.
 */
export function determineHospitalityGST(params: {
  serviceType: 'ROOM_ACCOMMODATION' | 'RESTAURANT_DINE_IN' | 'BANQUET_CATERING';
  declaredTariffInr: number;
  isInterState: boolean;
  transactionDate: string;
}): TaxDeterminationResult {
  const taxableMinor = Math.round(params.declaredTariffInr * 100);
  let sacCode = '996311';
  let totalRatePct = 12.0;

  if (params.serviceType === 'ROOM_ACCOMMODATION') {
    sacCode = '996311';
    totalRatePct = params.declaredTariffInr > 7500 ? 18.0 : 12.0;
  } else if (params.serviceType === 'RESTAURANT_DINE_IN') {
    sacCode = '996331';
    totalRatePct = params.declaredTariffInr > 7500 ? 18.0 : 5.0;
  } else if (params.serviceType === 'BANQUET_CATERING') {
    sacCode = '996337';
    totalRatePct = 18.0;
  }

  const totalTaxAmountMinor = Math.round((taxableMinor * totalRatePct) / 100);

  if (params.isInterState) {
    return {
      sacCode,
      taxableAmountMinor: taxableMinor,
      cgstRatePct: 0,
      cgstAmountMinor: 0,
      sgstRatePct: 0,
      sgstAmountMinor: 0,
      igstRatePct: totalRatePct,
      igstAmountMinor: totalTaxAmountMinor,
      totalTaxAmountMinor,
    };
  } else {
    const halfRate = totalRatePct / 2;
    const halfAmount = Math.round(totalTaxAmountMinor / 2);
    return {
      sacCode,
      taxableAmountMinor: taxableMinor,
      cgstRatePct: halfRate,
      cgstAmountMinor: halfAmount,
      sgstRatePct: halfRate,
      sgstAmountMinor: totalTaxAmountMinor - halfAmount,
      igstRatePct: 0,
      igstAmountMinor: 0,
      totalTaxAmountMinor,
    };
  }
}

/**
 * Statutory GST Return Export.
 * Live submission to government IRP without human authorization is strictly rejected.
 */
export function submitStatutoryTaxReturn(params: {
  returnType: 'GSTR-1' | 'GSTR-3B';
  taxPeriod: string;
  isHumanAuthorized: boolean;
  authorizerId?: string;
}): { returnId: string; status: 'SUBMITTED' | 'PREPARED_FOR_REVIEW' } {
  if (!params.isHumanAuthorized || !params.authorizerId) {
    throw new Error('STATUTORY_SUBMISSION_UNAUTHORIZED: Live submission of government tax filings cannot be initiated autonomously by AI; explicit taxpayer authorization required');
  }

  return {
    returnId: `tax-ret-${Date.now()}`,
    status: 'SUBMITTED',
  };
}
