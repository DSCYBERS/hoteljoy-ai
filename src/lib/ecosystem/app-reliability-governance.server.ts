/**
 * Phase 18: App Reliability & Emergency Suspension Governance
 * Multi-scope emergency suspension, rate-limit quotas, and PMS isolation circuit breaker.
 */

export type SuspensionScope = 'VERSION' | 'APP' | 'PUBLISHER' | 'TENANT_GRANT';

export interface AppSuspensionRecord {
  suspensionId: string;
  scope: SuspensionScope;
  targetId: string; // version, appId, publisherId, or grantId
  reason: string;
  suspendedBy: string;
  active: boolean;
  suspendedAt: string;
}

export class AppReliabilityGovernance {
  private suspensions = new Map<string, AppSuspensionRecord>(); // targetId -> suspension
  private apiCallCounters = new Map<string, { count: number; windowStart: number }>();

  public suspendTarget(params: {
    suspensionId: string;
    scope: SuspensionScope;
    targetId: string;
    reason: string;
    suspendedBy: string;
  }): AppSuspensionRecord {
    const record: AppSuspensionRecord = {
      suspensionId: params.suspensionId,
      scope: params.scope,
      targetId: params.targetId,
      reason: params.reason,
      suspendedBy: params.suspendedBy,
      active: true,
      suspendedAt: new Date().toISOString(),
    };

    this.suspensions.set(params.targetId, record);
    return record;
  }

  public isSuspended(targetId: string): boolean {
    const sub = this.suspensions.get(targetId);
    return sub ? sub.active : false;
  }

  public liftSuspension(targetId: string): void {
    const sub = this.suspensions.get(targetId);
    if (sub) {
      sub.active = false;
    }
  }

  public getAppTelemetry(appId: string) {
    const isSuspended = this.isSuspended(appId);
    return {
      appId,
      isSuspended,
      apiCallCount: this.apiCallCounters.get(appId)?.count ?? 0,
      status: isSuspended ? 'SUSPENDED' : 'HEALTHY',
    };
  }

  public setSuspensionLevel(appId: string, level: string, reason: string, actionBy: string) {
    return this.suspendTarget({
      suspensionId: `susp_${Date.now()}`,
      scope: 'APP',
      targetId: appId,
      reason: `[${level}] ${reason}`,
      suspendedBy: actionBy,
    });
  }

  /**
   * Fair-use API quota check per app per minute
   */
  public checkRateLimit(appId: string, limitPerMinute = 120): boolean {
    const now = Date.now();
    const entry = this.apiCallCounters.get(appId) ?? { count: 0, windowStart: now };

    if (now - entry.windowStart > 60 * 1000) {
      // Reset window
      entry.count = 1;
      entry.windowStart = now;
      this.apiCallCounters.set(appId, entry);
      return true;
    }

    if (entry.count >= limitPerMinute) {
      return false; // Quota exceeded
    }

    entry.count += 1;
    this.apiCallCounters.set(appId, entry);
    return true;
  }

  public clear(): void {
    this.suspensions.clear();
    this.apiCallCounters.clear();
  }
}

export const appReliabilityGovernance = new AppReliabilityGovernance();
