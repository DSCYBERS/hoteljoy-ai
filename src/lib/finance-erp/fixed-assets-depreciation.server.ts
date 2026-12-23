import { postJournalEntry, JournalEntry } from './general-ledger-engine.server';

export type AssetCategory = 'BUILDING' | 'PLANT_MACHINERY' | 'FF_AND_E' | 'IT_HARDWARE';

export interface FixedAsset {
  id: string;
  propertyId: string;
  legalEntityId: string;
  assetCode: string;
  assetName: string;
  category: AssetCategory;
  acquisitionDate: string;
  acquisitionCostMinor: number;
  residualValueMinor: number;
  usefulLifeMonths: number;
  accumulatedDepreciationMinor: number;
  status: 'ACTIVE' | 'FULLY_DEPRECIATED' | 'DISPOSED';
  capitalizedAt: string;
}

export interface DepreciationRunRecord {
  id: string;
  legalEntityId: string;
  fiscalPeriodId: string;
  runDate: string;
  totalDepreciationMinor: number;
  assetsDepreciatedCount: number;
  journalEntryId: string;
  status: 'POSTED';
}

const fixedAssets = new Map<string, FixedAsset>();
const depreciationRuns = new Map<string, DepreciationRunRecord>(); // key: legalEntityId:fiscalPeriodId

export function resetFixedAssetsEngine(): void {
  fixedAssets.clear();
  depreciationRuns.clear();
}

/**
 * Capitalizes a qualified fixed asset.
 * Enforces Capitalization Threshold (>= $1,000 / 100,000 minor units).
 */
export function capitalizeFixedAsset(params: {
  id: string;
  propertyId: string;
  legalEntityId: string;
  assetCode: string;
  assetName: string;
  category: AssetCategory;
  acquisitionDate: string;
  acquisitionCostMinor: number;
  residualValueMinor?: number;
  usefulLifeMonths: number;
}): { asset: FixedAsset; journal: JournalEntry } {
  // Threshold check
  if (params.acquisitionCostMinor < 100000) {
    throw new Error('CAPITALIZATION_THRESHOLD_NOT_MET: Asset cost is below $1,000 capitalization threshold; must be expensed as operating supplies');
  }

  const asset: FixedAsset = {
    ...params,
    residualValueMinor: params.residualValueMinor || 0,
    accumulatedDepreciationMinor: 0,
    status: 'ACTIVE',
    capitalizedAt: new Date().toISOString(),
  };
  fixedAssets.set(asset.id, asset);

  const journal = postJournalEntry({
    id: `jnl-asset-cap-${asset.id}`,
    legalEntityId: params.legalEntityId,
    propertyId: params.propertyId,
    entryNumber: `CAP-${asset.assetCode}`,
    businessDate: params.acquisitionDate,
    sourceSystem: 'FIXED_ASSETS',
    sourceEventId: asset.id,
    sourceReference: `Capitalization of asset ${asset.assetName} (${asset.assetCode})`,
    effectType: 'ASSET_CAPITALIZATION',
    lines: [
      {
        accountCode: '1310_FIXED_ASSETS',
        description: `Capitalized asset ${asset.assetName}`,
        debitMinor: params.acquisitionCostMinor,
        creditMinor: 0,
      },
      {
        accountCode: '1010_CASH_AND_BANK',
        description: `Cash outflow for equipment acquisition`,
        debitMinor: 0,
        creditMinor: params.acquisitionCostMinor,
      },
    ],
  });

  return { asset, journal };
}

/**
 * Executes a Monthly Straight-Line Depreciation Run.
 * Strictly IDEMPOTENT: Re-running for the same fiscal period is rejected.
 */
export function executeMonthlyDepreciationRun(params: {
  legalEntityId: string;
  propertyId: string;
  fiscalPeriodId: string;
  runDate: string;
}): { run: DepreciationRunRecord; journal: JournalEntry } {
  const runKey = `${params.legalEntityId}:${params.fiscalPeriodId}`;
  if (depreciationRuns.has(runKey)) {
    throw new Error(`DUPLICATE_DEPRECIATION_RUN_REJECTED: Depreciation has already been posted for period ${params.fiscalPeriodId}`);
  }

  let totalDepreciationMinor = 0;
  let assetCount = 0;

  for (const asset of fixedAssets.values()) {
    if (asset.legalEntityId === params.legalEntityId && asset.status === 'ACTIVE') {
      const depreciableBasis = asset.acquisitionCostMinor - asset.residualValueMinor;
      const monthlyAmount = Math.round(depreciableBasis / asset.usefulLifeMonths);

      const remainingToDepreciate = depreciableBasis - asset.accumulatedDepreciationMinor;
      const actualDepreciation = Math.min(monthlyAmount, remainingToDepreciate);

      if (actualDepreciation > 0) {
        asset.accumulatedDepreciationMinor += actualDepreciation;
        totalDepreciationMinor += actualDepreciation;
        assetCount++;

        if (asset.accumulatedDepreciationMinor >= depreciableBasis) {
          asset.status = 'FULLY_DEPRECIATED';
        }
      }
    }
  }

  if (totalDepreciationMinor === 0) {
    throw new Error('No active depreciable assets found for this period');
  }

  const journal = postJournalEntry({
    id: `jnl-depr-${params.legalEntityId}-${params.fiscalPeriodId}`,
    legalEntityId: params.legalEntityId,
    propertyId: params.propertyId,
    entryNumber: `DEPR-${params.fiscalPeriodId}`,
    businessDate: params.runDate,
    sourceSystem: 'DEPRECIATION_ENGINE',
    sourceEventId: `${params.fiscalPeriodId}:depr_run`,
    sourceReference: `Monthly depreciation run for period ${params.fiscalPeriodId}`,
    effectType: 'MONTHLY_DEPRECIATION_RUN',
    lines: [
      {
        accountCode: '5030_DEPRECIATION_EXPENSE',
        description: `Monthly straight-line depreciation for ${assetCount} assets`,
        debitMinor: totalDepreciationMinor,
        creditMinor: 0,
      },
      {
        accountCode: '1320_ACCUMULATED_DEPRECIATION',
        description: `Accumulated depreciation contra-asset`,
        debitMinor: 0,
        creditMinor: totalDepreciationMinor,
      },
    ],
  });

  const run: DepreciationRunRecord = {
    id: `depr-run-${Date.now()}`,
    legalEntityId: params.legalEntityId,
    fiscalPeriodId: params.fiscalPeriodId,
    runDate: params.runDate,
    totalDepreciationMinor,
    assetsDepreciatedCount: assetCount,
    journalEntryId: journal.id,
    status: 'POSTED',
  };

  depreciationRuns.set(runKey, run);
  return { run, journal };
}

/**
 * Disposes of a fixed asset, writing off cost and accumulated depreciation,
 * recording cash proceeds, and posting gain/loss on disposal.
 */
export function disposeFixedAsset(params: {
  assetId: string;
  disposalDate: string;
  proceedsMinor: number;
}): { asset: FixedAsset; journal: JournalEntry } {
  const asset = fixedAssets.get(params.assetId);
  if (!asset) throw new Error(`Asset ${params.assetId} not found`);

  const netBookValueMinor = asset.acquisitionCostMinor - asset.accumulatedDepreciationMinor;
  const gainOrLossMinor = params.proceedsMinor - netBookValueMinor; // positive is gain, negative is loss

  asset.status = 'DISPOSED';

  const lines: any[] = [
    {
      accountCode: '1010_CASH_AND_BANK',
      description: `Disposal proceeds from sale of ${asset.assetName}`,
      debitMinor: params.proceedsMinor,
      creditMinor: 0,
    },
    {
      accountCode: '1320_ACCUMULATED_DEPRECIATION',
      description: `Derecognize accumulated depreciation`,
      debitMinor: asset.accumulatedDepreciationMinor,
      creditMinor: 0,
    },
    {
      accountCode: '1310_FIXED_ASSETS',
      description: `Derecognize asset historical acquisition cost`,
      debitMinor: 0,
      creditMinor: asset.acquisitionCostMinor,
    },
  ];

  if (gainOrLossMinor > 0) {
    // Gain on disposal (Credit)
    lines.push({
      accountCode: '4920_GAIN_ON_ASSET_DISPOSAL',
      description: `Gain on disposal of ${asset.assetName}`,
      debitMinor: 0,
      creditMinor: gainOrLossMinor,
    });
  } else if (gainOrLossMinor < 0) {
    // Loss on disposal (Debit)
    lines.push({
      accountCode: '5040_LOSS_ON_ASSET_DISPOSAL',
      description: `Loss on disposal of ${asset.assetName}`,
      debitMinor: Math.abs(gainOrLossMinor),
      creditMinor: 0,
    });
  }

  const journal = postJournalEntry({
    id: `jnl-dispose-${asset.id}`,
    legalEntityId: asset.legalEntityId,
    propertyId: asset.propertyId,
    entryNumber: `DISP-${asset.assetCode}`,
    businessDate: params.disposalDate,
    sourceSystem: 'FIXED_ASSETS_DISPOSAL',
    sourceEventId: `${asset.id}:disposal`,
    sourceReference: `Asset disposal and derecognition for ${asset.assetName}`,
    effectType: 'ASSET_DISPOSAL',
    lines,
  });

  return { asset, journal };
}
