/**
 * Phase 16: Contractual SLA Escalation Clock & Policy Engine
 * Calculates SLA compliance for first response and case resolution according to customer subscription tier.
 */

import { CasePriority } from './support-case-engine.server';
import { TenantTier } from './tenant-provisioning-orchestrator.server';

export interface SLAPolicy {
  tier: TenantTier;
  priority: CasePriority;
  targetFirstResponseMinutes: number;
  targetResolutionMinutes: number;
  businessHoursOnly: boolean;
}

export interface SLAClockRecord {
  id: string;
  caseId: string;
  tier: TenantTier;
  priority: CasePriority;
  targetFirstResponseMinutes: number;
  targetResolutionMinutes: number;
  caseCreatedAt: string;
  firstResponseAt?: string;
  resolvedAt?: string;
  pausedMinutes: number;
  totalActiveMinutes: number;
  responseSlaMet?: boolean;
  resolutionSlaMet?: boolean;
  isBreached: boolean;
}

const DEFAULT_POLICIES: SLAPolicy[] = [
  // ENTERPRISE
  { tier: 'ENTERPRISE', priority: 'P1_CRITICAL', targetFirstResponseMinutes: 15, targetResolutionMinutes: 120, businessHoursOnly: false },
  { tier: 'ENTERPRISE', priority: 'P2_MAJOR', targetFirstResponseMinutes: 30, targetResolutionMinutes: 360, businessHoursOnly: false },
  { tier: 'ENTERPRISE', priority: 'P3_STANDARD', targetFirstResponseMinutes: 120, targetResolutionMinutes: 1440, businessHoursOnly: false },
  { tier: 'ENTERPRISE', priority: 'P4_LOW', targetFirstResponseMinutes: 480, targetResolutionMinutes: 4320, businessHoursOnly: false },
  // PREMIUM
  { tier: 'PREMIUM', priority: 'P1_CRITICAL', targetFirstResponseMinutes: 30, targetResolutionMinutes: 240, businessHoursOnly: false },
  { tier: 'PREMIUM', priority: 'P2_MAJOR', targetFirstResponseMinutes: 60, targetResolutionMinutes: 480, businessHoursOnly: false },
  { tier: 'PREMIUM', priority: 'P3_STANDARD', targetFirstResponseMinutes: 240, targetResolutionMinutes: 2880, businessHoursOnly: true },
  { tier: 'PREMIUM', priority: 'P4_LOW', targetFirstResponseMinutes: 720, targetResolutionMinutes: 5760, businessHoursOnly: true },
  // STANDARD
  { tier: 'STANDARD', priority: 'P1_CRITICAL', targetFirstResponseMinutes: 60, targetResolutionMinutes: 480, businessHoursOnly: false },
  { tier: 'STANDARD', priority: 'P2_MAJOR', targetFirstResponseMinutes: 120, targetResolutionMinutes: 1440, businessHoursOnly: true },
  { tier: 'STANDARD', priority: 'P3_STANDARD', targetFirstResponseMinutes: 480, targetResolutionMinutes: 4320, businessHoursOnly: true },
  { tier: 'STANDARD', priority: 'P4_LOW', targetFirstResponseMinutes: 1440, targetResolutionMinutes: 10080, businessHoursOnly: true },
];

class SLAEscalationClock {
  private clocks = new Map<string, SLAClockRecord>(); // caseId -> clock

  public startClock(params: {
    caseId: string;
    tier: TenantTier;
    priority: CasePriority;
    createdAt?: string;
  }): SLAClockRecord {
    const policy = DEFAULT_POLICIES.find(
      (p) => p.tier === params.tier && p.priority === params.priority
    ) ?? {
      tier: params.tier,
      priority: params.priority,
      targetFirstResponseMinutes: 60,
      targetResolutionMinutes: 480,
      businessHoursOnly: false,
    };

    const record: SLAClockRecord = {
      id: `sla_${Math.random().toString(36).substring(2, 11)}`,
      caseId: params.caseId,
      tier: params.tier,
      priority: params.priority,
      targetFirstResponseMinutes: policy.targetFirstResponseMinutes,
      targetResolutionMinutes: policy.targetResolutionMinutes,
      caseCreatedAt: params.createdAt ?? new Date().toISOString(),
      pausedMinutes: 0,
      totalActiveMinutes: 0,
      isBreached: false,
    };

    this.clocks.set(params.caseId, record);
    return record;
  }

  public recordFirstResponse(params: {
    caseId: string;
    respondedAt?: string;
  }): SLAClockRecord {
    const clock = this.clocks.get(params.caseId);
    if (!clock) {
      throw new Error(`SLA clock for case ${params.caseId} not found`);
    }

    const responded = params.respondedAt ? new Date(params.respondedAt) : new Date();
    const created = new Date(clock.caseCreatedAt);
    const elapsedMinutes = Math.max(0, Math.round((responded.getTime() - created.getTime()) / 60000) - clock.pausedMinutes);

    clock.firstResponseAt = responded.toISOString();
    clock.responseSlaMet = elapsedMinutes <= clock.targetFirstResponseMinutes;
    if (!clock.responseSlaMet) {
      clock.isBreached = true;
    }

    return clock;
  }

  public recordResolution(params: {
    caseId: string;
    resolvedAt?: string;
  }): SLAClockRecord {
    const clock = this.clocks.get(params.caseId);
    if (!clock) {
      throw new Error(`SLA clock for case ${params.caseId} not found`);
    }

    const resolved = params.resolvedAt ? new Date(params.resolvedAt) : new Date();
    const created = new Date(clock.caseCreatedAt);
    const elapsedMinutes = Math.max(0, Math.round((resolved.getTime() - created.getTime()) / 60000) - clock.pausedMinutes);

    clock.resolvedAt = resolved.toISOString();
    clock.totalActiveMinutes = elapsedMinutes;
    clock.resolutionSlaMet = elapsedMinutes <= clock.targetResolutionMinutes;
    if (!clock.resolutionSlaMet) {
      clock.isBreached = true;
    }

    return clock;
  }

  public addPausedMinutes(caseId: string, minutes: number): SLAClockRecord {
    const clock = this.clocks.get(caseId);
    if (!clock) {
      throw new Error(`SLA clock for case ${caseId} not found`);
    }

    clock.pausedMinutes += minutes;
    return clock;
  }

  public getClock(caseId: string): SLAClockRecord | null {
    return this.clocks.get(caseId) || null;
  }

  public reset(): void {
    this.clocks.clear();
  }
}

export const slaEscalationClock = new SLAEscalationClock();
