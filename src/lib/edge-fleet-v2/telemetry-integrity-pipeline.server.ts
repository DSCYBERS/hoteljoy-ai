export type TelemetryQualityScore =
  | 'VALID'
  | 'STALE'
  | 'OUT_OF_RANGE'
  | 'CLOCK_DRIFT'
  | 'INTERPOLATED'
  | 'ANOMALOUS';

export interface TelemetryReadingInput {
  nodeId: string;
  metricKey: string;
  value: number;
  unit: string;
  timestamp: string;
  rawHex?: string;
  metadata?: Record<string, any>;
}

export interface TelemetryReadingProcessed extends TelemetryReadingInput {
  qualityScore: TelemetryQualityScore;
  quarantined: boolean;
  quarantineReason?: string;
}

export interface TelemetryBatchEnvelope {
  propertyId: string;
  edgeGatewayId: string;
  batchId: string;
  emittedAt: string;
  sequenceNumber: number;
  readings: TelemetryReadingInput[];
}

export interface TelemetryQualityFinding {
  id: string;
  propertyId: string;
  nodeId: string;
  metricKey: string;
  value: number;
  qualityScore: TelemetryQualityScore;
  reason: string;
  rawPayload: Record<string, any>;
  quarantined: boolean;
  detectedAt: string;
}

// In-memory telemetry storage
const processedBatches = new Set<string>();
const recentReadingsByNode = new Map<string, TelemetryReadingProcessed[]>();
const qualityFindings: TelemetryQualityFinding[] = [];

// Historical flatline tracker: Map<nodeId:metricKey, { lastValue: number, count: number }>
const flatlineTracker = new Map<string, { lastValue: number; count: number }>();

export function resetTelemetryPipeline(): void {
  processedBatches.clear();
  recentReadingsByNode.clear();
  qualityFindings.length = 0;
  flatlineTracker.clear();
}

/**
 * Ingests a telemetry batch, performs envelope and quality validation,
 * and separates quarantined readings from valid readings.
 */
export function ingestTelemetryBatch(batch: TelemetryBatchEnvelope): {
  batchId: string;
  totalReceived: number;
  validCount: number;
  quarantinedCount: number;
  processedReadings: TelemetryReadingProcessed[];
} {
  // Deduplicate batches
  if (processedBatches.has(batch.batchId)) {
    return {
      batchId: batch.batchId,
      totalReceived: batch.readings.length,
      validCount: 0,
      quarantinedCount: 0,
      processedReadings: [],
    };
  }
  processedBatches.add(batch.batchId);

  const batchEmittedEpoch = new Date(batch.emittedAt).getTime();
  const processedReadings: TelemetryReadingProcessed[] = [];
  let validCount = 0;
  let quarantinedCount = 0;

  for (const raw of batch.readings) {
    const readingEpoch = new Date(raw.timestamp).getTime();
    let qualityScore: TelemetryQualityScore = 'VALID';
    let quarantineReason: string | undefined;

    // 1. Clock Drift Check (> 120s divergence between reading and batch emission)
    if (Math.abs(batchEmittedEpoch - readingEpoch) > 120 * 1000) {
      qualityScore = 'CLOCK_DRIFT';
      quarantineReason = `Timestamp diverged from edge gateway clock by ${Math.round(Math.abs(batchEmittedEpoch - readingEpoch) / 1000)}s (>120s limit)`;
    }

    // 2. Physical Range Bounds Check
    if (qualityScore === 'VALID') {
      if (raw.metricKey.includes('temp') || raw.metricKey.includes('temperature')) {
        if (raw.value < -10 || raw.value > 60) {
          qualityScore = 'OUT_OF_RANGE';
          quarantineReason = `Temperature value ${raw.value}°C exceeds physical reality envelope [-10°C, 60°C]`;
        }
      } else if (raw.metricKey.includes('humidity')) {
        if (raw.value < 0 || raw.value > 100) {
          qualityScore = 'OUT_OF_RANGE';
          quarantineReason = `Humidity value ${raw.value}% exceeds physical bounds [0%, 100%]`;
        }
      } else if (raw.metricKey.includes('power_kw') || raw.metricKey.includes('kw')) {
        if (raw.value < 0 || raw.value > 10000) {
          qualityScore = 'OUT_OF_RANGE';
          quarantineReason = `Power reading ${raw.value} kW is outside valid range [0, 10000 kW]`;
        }
      }
    }

    // 3. High Slew Rate / Anomaly Check
    if (qualityScore === 'VALID') {
      const history = recentReadingsByNode.get(raw.nodeId) || [];
      const previousReading = history[history.length - 1];
      if (previousReading && previousReading.metricKey === raw.metricKey) {
        const timeDeltaSeconds = Math.max(1, (readingEpoch - new Date(previousReading.timestamp).getTime()) / 1000);
        const valueDelta = Math.abs(raw.value - previousReading.value);
        const ratePerSecond = valueDelta / timeDeltaSeconds;

        // If temperature changes faster than 1.0°C per second, it is physically anomalous
        if ((raw.metricKey.includes('temp') || raw.metricKey.includes('temperature')) && ratePerSecond > 1.0) {
          qualityScore = 'ANOMALOUS';
          quarantineReason = `Unphysical slew rate detected: ${ratePerSecond.toFixed(2)}°C/s exceeds sensor limit 1.0°C/s`;
        }
      }
    }

    // 4. Stale Flatline Sensor Check (>= 12 cycles of exactly identical non-zero analog reading)
    const trackerKey = `${raw.nodeId}:${raw.metricKey}`;
    const flatTracker = flatlineTracker.get(trackerKey) || { lastValue: raw.value, count: 0 };
    if (flatTracker.lastValue === raw.value) {
      flatTracker.count += 1;
    } else {
      flatTracker.lastValue = raw.value;
      flatTracker.count = 1;
    }
    flatlineTracker.set(trackerKey, flatTracker);

    if (flatTracker.count >= 12 && qualityScore === 'VALID') {
      qualityScore = 'STALE';
      quarantineReason = `Sensor flatlined: exactly identical value ${raw.value} across ${flatTracker.count} consecutive polling cycles`;
    }

    const isQuarantined = qualityScore !== 'VALID';
    if (isQuarantined) {
      quarantinedCount++;
      qualityFindings.push({
        id: `finding-${Date.now()}-${Math.floor(Math.random() * 10000)}`,
        propertyId: batch.propertyId,
        nodeId: raw.nodeId,
        metricKey: raw.metricKey,
        value: raw.value,
        qualityScore,
        reason: quarantineReason || 'Invalid reading',
        rawPayload: { ...raw, batchId: batch.batchId },
        quarantined: true,
        detectedAt: new Date().toISOString(),
      });
    } else {
      validCount++;
    }

    const processed: TelemetryReadingProcessed = {
      ...raw,
      qualityScore,
      quarantined: isQuarantined,
      quarantineReason,
    };

    processedReadings.push(processed);

    // Save into history
    const history = recentReadingsByNode.get(raw.nodeId) || [];
    history.push(processed);
    if (history.length > 100) history.shift();
    recentReadingsByNode.set(raw.nodeId, history);
  }

  return {
    batchId: batch.batchId,
    totalReceived: batch.readings.length,
    validCount,
    quarantinedCount,
    processedReadings,
  };
}

export function getRecentTelemetry(nodeId: string, limit: number = 20): TelemetryReadingProcessed[] {
  const history = recentReadingsByNode.get(nodeId) || [];
  return history.slice(-limit);
}

export function getValidReadingsForNode(nodeId: string): TelemetryReadingProcessed[] {
  const history = recentReadingsByNode.get(nodeId) || [];
  return history.filter(r => !r.quarantined && r.qualityScore === 'VALID');
}

export function getTelemetryFindings(propertyId?: string): TelemetryQualityFinding[] {
  if (!propertyId) return [...qualityFindings];
  return qualityFindings.filter(f => f.propertyId === propertyId);
}
