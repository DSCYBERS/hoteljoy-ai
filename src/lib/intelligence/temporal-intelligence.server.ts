/**
 * Phase 14 V2: Temporal Intelligence & Historical Replay Engine
 * Bitemporal tracking (effective time vs system time), as-of cutoff replay,
 * and current corrected vs historical report restatements.
 */

export interface TemporalSnapshotRecord {
  id: string;
  tenantId: string;
  propertyId: string;
  propertyBusinessDate: string; // YYYY-MM-DD
  financialAccountingDate: string; // YYYY-MM-DD
  eventOccurredAt: string;
  sourceEffectiveAt: string;
  sourceRecordedAt: string;
  ingestedAt: string;
  asOfCutoff: string;
  roomsAvailable: number;
  roomsSold: number;
  roomRevenueMinorUnits: number;
  totalRevenueMinorUnits: number;
  gopMinorUnits: number;
  laborCostMinorUnits: number;
  trustStatus: 'VERIFIED' | 'PROVISIONAL' | 'DEGRADED' | 'STALE' | 'BLOCKED' | 'UNKNOWN';
}

export class TemporalIntelligenceService {
  private snapshots: TemporalSnapshotRecord[] = [];

  public reset(): void {
    this.snapshots = [];
  }

  public recordSnapshot(record: TemporalSnapshotRecord): TemporalSnapshotRecord {
    this.snapshots.push({ ...record });
    return record;
  }

  /**
   * Reconstruct historical reporting as it was known at a specific as-of cutoff.
   */
  public queryAsOfCutoff(
    tenantId: string,
    propertyId: string,
    propertyBusinessDate: string,
    asOfCutoff: string
  ): TemporalSnapshotRecord | undefined {
    // Filter records recorded/ingested on or before asOfCutoff
    const eligible = this.snapshots.filter(
      (s) =>
        s.tenantId === tenantId &&
        s.propertyId === propertyId &&
        s.propertyBusinessDate === propertyBusinessDate &&
        s.asOfCutoff <= asOfCutoff
    );

    if (eligible.length === 0) return undefined;

    // Return the latest record up to that cutoff
    eligible.sort((a, b) => b.asOfCutoff.localeCompare(a.asOfCutoff));
    return eligible[0];
  }

  /**
   * Compare historical report at publication cutoff vs latest corrected view today.
   */
  public compareHistoricalVsCurrentView(
    tenantId: string,
    propertyId: string,
    propertyBusinessDate: string,
    historicalCutoff: string
  ): {
    historicalSnapshot?: TemporalSnapshotRecord;
    currentCorrectedSnapshot?: TemporalSnapshotRecord;
    isRestatementRequired: boolean;
    revenueDeltaMinorUnits: number;
    gopDeltaMinorUnits: number;
    explanation: string;
  } {
    const historical = this.queryAsOfCutoff(tenantId, propertyId, propertyBusinessDate, historicalCutoff);

    // Latest known record
    const latestList = this.snapshots
      .filter(
        (s) =>
          s.tenantId === tenantId &&
          s.propertyId === propertyId &&
          s.propertyBusinessDate === propertyBusinessDate
      )
      .sort((a, b) => b.asOfCutoff.localeCompare(a.asOfCutoff));

    const current = latestList[0];

    if (!historical || !current) {
      return {
        historicalSnapshot: historical,
        currentCorrectedSnapshot: current,
        isRestatementRequired: false,
        revenueDeltaMinorUnits: 0,
        gopDeltaMinorUnits: 0,
        explanation: 'Insufficient snapshot records to evaluate restatement.',
      };
    }

    const revDelta = current.totalRevenueMinorUnits - historical.totalRevenueMinorUnits;
    const gopDelta = current.gopMinorUnits - historical.gopMinorUnits;
    const isRestatementRequired = revDelta !== 0 || gopDelta !== 0;

    const explanation = isRestatementRequired
      ? `Restatement detected: Late-arriving source adjustments altered Total Revenue by ${revDelta} and GOP by ${gopDelta} minor units since cutoff ${historicalCutoff}.`
      : 'Historical report matches current view. Zero variance detected.';

    return {
      historicalSnapshot: historical,
      currentCorrectedSnapshot: current,
      isRestatementRequired,
      revenueDeltaMinorUnits: revDelta,
      gopDeltaMinorUnits: gopDelta,
      explanation,
    };
  }
}

export const temporalIntelligenceService = new TemporalIntelligenceService();
