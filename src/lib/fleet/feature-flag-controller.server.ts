/**
 * Phase 16: OpenFeature Rollout Controls & Fleet Rings
 * Provides property and cohort targeted feature flags with autonomous error rollback circuits.
 */

import { TenantTier } from './tenant-provisioning-orchestrator.server';

export type RolloutRing = 'CANARY' | 'EARLY_ADOPTER' | 'GENERAL_AVAILABILITY' | 'BETA';

export interface EvaluationContext {
  organizationId: string;
  propertyId: string;
  tier?: TenantTier;
  region?: string;
  propertyHealthScore?: number;
}

export interface FeatureFlag {
  flagKey: string;
  description: string;
  defaultValue: boolean | string | number | Record<string, unknown>;
  rolloutRing: RolloutRing;
  targetPercentage: number; // 0 to 100
  propertyWhitelist: string[];
  propertyBlacklist: string[];
  isActive: boolean;
  isRolledBack: boolean;
  rollbackReason?: string;
}

class FeatureFlagController {
  private flags = new Map<string, FeatureFlag>();

  public createOrUpdateFlag(params: {
    flagKey: string;
    description: string;
    defaultValue: boolean | string | number | Record<string, unknown>;
    rolloutRing?: RolloutRing;
    targetPercentage?: number;
    propertyWhitelist?: string[];
    propertyBlacklist?: string[];
  }): FeatureFlag {
    const flag: FeatureFlag = {
      flagKey: params.flagKey,
      description: params.description,
      defaultValue: params.defaultValue,
      rolloutRing: params.rolloutRing ?? 'CANARY',
      targetPercentage: params.targetPercentage ?? 0,
      propertyWhitelist: params.propertyWhitelist ?? [],
      propertyBlacklist: params.propertyBlacklist ?? [],
      isActive: true,
      isRolledBack: false,
    };

    this.flags.set(params.flagKey, flag);
    return flag;
  }

  public evaluateBooleanFlag(flagKey: string, context: EvaluationContext): boolean {
    const flag = this.flags.get(flagKey);
    if (!flag || !flag.isActive || flag.isRolledBack) {
      return false;
    }

    // Explicit blacklist check
    if (flag.propertyBlacklist.includes(context.propertyId)) {
      return false;
    }

    // Explicit whitelist check
    if (flag.propertyWhitelist.includes(context.propertyId)) {
      return true;
    }

    // Health score safety circuit: If health score < 85, omit from early rollouts
    if (context.propertyHealthScore !== undefined && context.propertyHealthScore < 85 && flag.rolloutRing !== 'GENERAL_AVAILABILITY') {
      return false;
    }

    // Rollout percentage evaluation (deterministic hash)
    if (flag.targetPercentage >= 100) return true;
    if (flag.targetPercentage <= 0) return false;

    // Simple deterministic hash of propertyId + flagKey
    const hashStr = `${context.propertyId}:${flagKey}`;
    let hash = 0;
    for (let i = 0; i < hashStr.length; i++) {
      hash = (hash << 5) - hash + hashStr.charCodeAt(i);
      hash |= 0;
    }
    const bucket = Math.abs(hash) % 100;
    return bucket < flag.targetPercentage;
  }

  public triggerAutomatedRollback(flagKey: string, reason: string): FeatureFlag {
    const flag = this.flags.get(flagKey);
    if (!flag) {
      throw new Error(`Flag ${flagKey} not found`);
    }

    flag.isRolledBack = true;
    flag.rollbackReason = reason;
    return flag;
  }

  public getFlag(flagKey: string): FeatureFlag | null {
    return this.flags.get(flagKey) || null;
  }

  public reset(): void {
    this.flags.clear();
  }
}

export const featureFlagController = new FeatureFlagController();
