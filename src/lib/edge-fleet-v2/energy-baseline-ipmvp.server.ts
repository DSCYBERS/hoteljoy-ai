export interface EnergyBaselineVersion {
  id: string;
  propertyId: string;
  baselineName: string;
  modelType: 'IPMVP_OPTION_C' | 'IPMVP_OPTION_B';
  cddBaseTemp: number;
  hddBaseTemp: number;
  betaIntercept: number;
  betaCdd: number;
  betaHdd: number;
  betaOccupancy: number;
  rSquared: number;
  validFrom: string;
  validTo: string;
  createdAt: string;
}

export interface IPMVPMeasurementReview {
  id: string;
  propertyId: string;
  baselineVersionId: string;
  reportingPeriodStart: string;
  reportingPeriodEnd: string;
  actualKwh: number;
  baselineAdjustedKwh: number;
  savedKwh: number;
  savedCostUsd: number;
  fractionalUncertaintyPct: number;
  highUncertaintyFlag: boolean;
  verifiedBy?: string;
  createdAt: string;
}

const baselines = new Map<string, EnergyBaselineVersion>();
const reviews: IPMVPMeasurementReview[] = [];

export function resetEnergyBaselineIPMVP(): void {
  baselines.clear();
  reviews.length = 0;
}

/**
 * Registers an IPMVP-compliant baseline regression model.
 */
export function registerBaselineVersion(params: {
  id: string;
  propertyId: string;
  baselineName: string;
  modelType: 'IPMVP_OPTION_C' | 'IPMVP_OPTION_B';
  cddBaseTemp?: number;
  hddBaseTemp?: number;
  betaIntercept: number;
  betaCdd: number;
  betaHdd: number;
  betaOccupancy: number;
  rSquared: number;
  validFrom: string;
  validTo: string;
}): EnergyBaselineVersion {
  // Goodness of fit check (IPMVP requires statistically sound R^2, typically >= 0.70 - 0.75)
  if (params.rSquared < 0.70) {
    throw new Error(`Baseline model rejected: R-squared ${params.rSquared} is below IPMVP threshold (0.70)`);
  }

  const baseline: EnergyBaselineVersion = {
    id: params.id,
    propertyId: params.propertyId,
    baselineName: params.baselineName,
    modelType: params.modelType,
    cddBaseTemp: params.cddBaseTemp ?? 18.3,
    hddBaseTemp: params.hddBaseTemp ?? 18.3,
    betaIntercept: params.betaIntercept,
    betaCdd: params.betaCdd,
    betaHdd: params.betaHdd,
    betaOccupancy: params.betaOccupancy,
    rSquared: params.rSquared,
    validFrom: params.validFrom,
    validTo: params.validTo,
    createdAt: new Date().toISOString(),
  };

  baselines.set(baseline.id, baseline);
  return baseline;
}

export function getBaselineVersions(propertyId: string): EnergyBaselineVersion[] {
  const result: EnergyBaselineVersion[] = [];
  for (const b of baselines.values()) {
    if (b.propertyId === propertyId) result.push(b);
  }
  return result;
}

/**
 * Generates an IPMVP-compliant M&V savings review.
 */
export function generateIPMVPReview(params: {
  id: string;
  propertyId: string;
  baselineVersionId: string;
  reportingPeriodStart: string;
  reportingPeriodEnd: string;
  actualKwh: number;
  actualCdd: number;
  actualHdd: number;
  actualOccupancyRooms: number;
  blendedUtilityRateUsd?: number;
  verifiedBy?: string;
  simulatedSampleNoiseFactor?: number;
}): IPMVPMeasurementReview {
  const baseline = baselines.get(params.baselineVersionId);
  if (!baseline) {
    throw new Error(`Baseline version ${params.baselineVersionId} not found`);
  }

  if (baseline.propertyId !== params.propertyId) {
    throw new Error(`Baseline ${params.baselineVersionId} belongs to a different property (tenant isolation violation)`);
  }

  // Adjusted baseline energy calculation: E_adj = beta0 + beta1*CDD + beta2*HDD + beta3*Occ
  const baselineAdjustedKwh =
    baseline.betaIntercept +
    baseline.betaCdd * params.actualCdd +
    baseline.betaHdd * params.actualHdd +
    baseline.betaOccupancy * params.actualOccupancyRooms;

  const savedKwh = Number((baselineAdjustedKwh - params.actualKwh).toFixed(2));
  const rate = params.blendedUtilityRateUsd ?? 0.15;
  const savedCostUsd = Number((savedKwh * rate).toFixed(2));

  // Compute fractional savings uncertainty at 90% confidence level (FS_90)
  // Standard IPMVP formula: FS90 = 1.645 * (SE / sqrt(N)) / Savings
  const sampleNoise = params.simulatedSampleNoiseFactor ?? 0.08;
  const nIntervals = 30; // 30 daily intervals in standard monthly reporting period
  const rawUncertainty = ((1.645 * sampleNoise) / Math.sqrt(nIntervals)) * (baselineAdjustedKwh / Math.max(1, Math.abs(savedKwh))) * 100;
  const fractionalUncertaintyPct = Number(Math.min(99.9, Math.max(1.0, rawUncertainty)).toFixed(2));
  const highUncertaintyFlag = fractionalUncertaintyPct > 25.0;

  const review: IPMVPMeasurementReview = {
    id: params.id,
    propertyId: params.propertyId,
    baselineVersionId: params.baselineVersionId,
    reportingPeriodStart: params.reportingPeriodStart,
    reportingPeriodEnd: params.reportingPeriodEnd,
    actualKwh: params.actualKwh,
    baselineAdjustedKwh: Number(baselineAdjustedKwh.toFixed(2)),
    savedKwh,
    savedCostUsd,
    fractionalUncertaintyPct,
    highUncertaintyFlag,
    verifiedBy: params.verifiedBy,
    createdAt: new Date().toISOString(),
  };

  reviews.push(review);
  return review;
}

export function getIPMVPReviews(propertyId: string): IPMVPMeasurementReview[] {
  return reviews.filter(r => r.propertyId === propertyId);
}
