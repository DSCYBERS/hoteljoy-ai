/**
 * Phase 16: Multi-Property Fleet Health Monitor & Telemetry Engine
 * Ingests runtime signals from properties and computes weighted composite health scores and anomalies.
 */

export type AlertSeverity = 'HEALTHY' | 'WARNING' | 'DEGRADED' | 'CRITICAL';

export interface TelemetrySignal {
  organizationId: string;
  propertyId: string;
  latencyP95Ms: number;
  errorRatePct: number; // e.g., 0.05 for 5%, 0.001 for 0.1%
  syncLagSec: number;
  edgeConnectivityPct: number; // 0 to 100
  timestamp?: string;
}

export interface AnomalyFinding {
  metric: 'LATENCY' | 'ERROR_RATE' | 'SYNC_LAG' | 'CONNECTIVITY';
  observedValue: number;
  threshold: number;
  description: string;
  detectedAt: string;
}

export interface PropertyHealthSnapshot {
  id: string;
  organizationId: string;
  propertyId: string;
  overallHealthScore: number; // 0 to 100
  subScores: {
    latencyScore: number;
    errorRateScore: number;
    syncLagScore: number;
    edgeConnectivityScore: number;
  };
  metrics: {
    latencyP95Ms: number;
    errorRatePct: number;
    syncLagSec: number;
    edgeConnectivityPct: number;
  };
  alertSeverity: AlertSeverity;
  activeAnomalies: AnomalyFinding[];
  capturedAt: string;
}

class FleetHealthMonitor {
  private snapshots = new Map<string, PropertyHealthSnapshot>(); // propertyId -> latest snapshot
  private history: PropertyHealthSnapshot[] = [];

  public ingestTelemetry(signal: TelemetrySignal): PropertyHealthSnapshot {
    if (signal.latencyP95Ms < 0 || signal.errorRatePct < 0 || signal.syncLagSec < 0) {
      throw new Error(`Invalid telemetry values: values cannot be negative`);
    }

    // 1. Compute sub-scores (0 to 100)
    // Latency: <150ms => 100, 500ms => 70, >1500ms => 0
    let latencyScore = 100;
    if (signal.latencyP95Ms > 150) {
      latencyScore = Math.max(0, Math.round(100 - ((signal.latencyP95Ms - 150) / 1350) * 100));
    }

    // Error rate: <0.001 (0.1%) => 100, 0.01 (1%) => 70, >0.05 (5%) => 0
    let errorRateScore = 100;
    if (signal.errorRatePct > 0.001) {
      errorRateScore = Math.max(0, Math.round(100 - ((signal.errorRatePct - 0.001) / 0.049) * 100));
    }

    // Sync lag: <1s => 100, 5s => 80, >30s => 0
    let syncLagScore = 100;
    if (signal.syncLagSec > 1.0) {
      syncLagScore = Math.max(0, Math.round(100 - ((signal.syncLagSec - 1.0) / 29.0) * 100));
    }

    // Edge connectivity: direct percentage clamped 0..100
    const edgeConnectivityScore = Math.max(0, Math.min(100, Math.round(signal.edgeConnectivityPct)));

    // Overall weighted health score
    const overallHealthScore = Math.round(
      0.35 * latencyScore +
      0.35 * errorRateScore +
      0.15 * syncLagScore +
      0.15 * edgeConnectivityScore
    );

    // 2. Identify anomalies
    const activeAnomalies: AnomalyFinding[] = [];
    const nowIso = signal.timestamp ?? new Date().toISOString();

    if (signal.latencyP95Ms > 500) {
      activeAnomalies.push({
        metric: 'LATENCY',
        observedValue: signal.latencyP95Ms,
        threshold: 500,
        description: `P95 API latency elevated at ${signal.latencyP95Ms}ms`,
        detectedAt: nowIso,
      });
    }

    if (signal.errorRatePct > 0.01) {
      activeAnomalies.push({
        metric: 'ERROR_RATE',
        observedValue: signal.errorRatePct,
        threshold: 0.01,
        description: `HTTP 5xx error rate elevated at ${(signal.errorRatePct * 100).toFixed(2)}%`,
        detectedAt: nowIso,
      });
    }

    if (signal.syncLagSec > 10.0) {
      activeAnomalies.push({
        metric: 'SYNC_LAG',
        observedValue: signal.syncLagSec,
        threshold: 10.0,
        description: `Database/Queue sync lag backlog at ${signal.syncLagSec}s`,
        detectedAt: nowIso,
      });
    }

    if (signal.edgeConnectivityPct < 80) {
      activeAnomalies.push({
        metric: 'CONNECTIVITY',
        observedValue: signal.edgeConnectivityPct,
        threshold: 80,
        description: `Edge hardware IoT gateway connectivity dropped to ${signal.edgeConnectivityPct}%`,
        detectedAt: nowIso,
      });
    }

    // 3. Determine severity
    let alertSeverity: AlertSeverity = 'HEALTHY';
    if (overallHealthScore < 50 || signal.errorRatePct > 0.05) {
      alertSeverity = 'CRITICAL';
    } else if (overallHealthScore < 75 || signal.errorRatePct > 0.02 || activeAnomalies.length >= 2) {
      alertSeverity = 'DEGRADED';
    } else if (overallHealthScore < 90 || activeAnomalies.length > 0) {
      alertSeverity = 'WARNING';
    }

    const snapshot: PropertyHealthSnapshot = {
      id: `hlt_${Math.random().toString(36).substring(2, 11)}`,
      organizationId: signal.organizationId,
      propertyId: signal.propertyId,
      overallHealthScore,
      subScores: {
        latencyScore,
        errorRateScore,
        syncLagScore,
        edgeConnectivityScore,
      },
      metrics: {
        latencyP95Ms: signal.latencyP95Ms,
        errorRatePct: signal.errorRatePct,
        syncLagSec: signal.syncLagSec,
        edgeConnectivityPct: signal.edgeConnectivityPct,
      },
      alertSeverity,
      activeAnomalies,
      capturedAt: nowIso,
    };

    this.snapshots.set(signal.propertyId, snapshot);
    this.history.push(snapshot);
    return snapshot;
  }

  public getPropertyHealth(propertyId: string): PropertyHealthSnapshot | null {
    return this.snapshots.get(propertyId) || null;
  }

  public getFleetOverview(): {
    totalProperties: number;
    healthyCount: number;
    warningCount: number;
    degradedCount: number;
    criticalCount: number;
    fleetAverageScore: number;
  } {
    const list = Array.from(this.snapshots.values());
    if (list.length === 0) {
      return {
        totalProperties: 0,
        healthyCount: 0,
        warningCount: 0,
        degradedCount: 0,
        criticalCount: 0,
        fleetAverageScore: 100,
      };
    }

    const healthyCount = list.filter((s) => s.alertSeverity === 'HEALTHY').length;
    const warningCount = list.filter((s) => s.alertSeverity === 'WARNING').length;
    const degradedCount = list.filter((s) => s.alertSeverity === 'DEGRADED').length;
    const criticalCount = list.filter((s) => s.alertSeverity === 'CRITICAL').length;
    const fleetAverageScore = Math.round(list.reduce((acc, s) => acc + s.overallHealthScore, 0) / list.length);

    return {
      totalProperties: list.length,
      healthyCount,
      warningCount,
      degradedCount,
      criticalCount,
      fleetAverageScore,
    };
  }

  public reset(): void {
    this.snapshots.clear();
    this.history = [];
  }
}

export const fleetHealthMonitor = new FleetHealthMonitor();
