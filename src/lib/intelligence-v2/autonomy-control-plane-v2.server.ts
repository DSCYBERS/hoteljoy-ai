/**
 * Phase 9 V2 — Autonomy Control Plane & Emergency Stop Engine
 * Controls operational autonomy levels (0 to 4), risk tier classifications, shadow mode,
 * two-person rule enforcement, and 5-scope emergency stop.
 */

export type AutonomyLevelV2 =
  | 0 // Observational (Read-only)
  | 1 // Advisory (Recommendations only)
  | 2 // Human-Confirmed (Human must approve every proposal)
  | 3 // Conditional Autonomous (Low risk auto-executes; Medium/High/Critical require human)
  | 4; // High Autonomy (Low & Medium auto-execute; High/Critical require dual human review)

export type ActionRiskTierV2 = 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';

export type EmergencyStopScopeV2 = 'GLOBAL' | 'ORGANIZATION' | 'PROPERTY' | 'AGENT' | 'TOOL_CATEGORY';

export interface EmergencyStopRecordV2 {
  stopId: string;
  scope: EmergencyStopScopeV2;
  targetId: string; // 'ALL' for GLOBAL, orgId, propertyId, agentName, or toolCategory
  reason: string;
  activatedBy: string;
  activatedAt: string;
  isActive: boolean;
  deactivatedBy?: string;
  deactivatedAt?: string;
}

export interface PropertyAutonomyPolicyV2 {
  propertyId: string;
  tenantId: string;
  autonomyLevel: AutonomyLevelV2;
  shadowModeEnabled: boolean; // if true, AI logs simulated actions but produces zero business writes
  maxAutoExecuteSpendUsd: number; // e.g. $100 max per automated action
  requireTwoPersonRuleForHighRisk: boolean;
  updatedAt: string;
  updatedBy: string;
}

class AutonomyControlPlaneV2Store {
  private propertyPolicies = new Map<string, PropertyAutonomyPolicyV2>();
  private emergencyStops = new Map<string, EmergencyStopRecordV2>();

  constructor() {
    this.seedDefaultPolicy();
  }

  public reset(): void {
    this.propertyPolicies.clear();
    this.emergencyStops.clear();
    this.seedDefaultPolicy();
  }

  private seedDefaultPolicy(): void {
    const defaultProp = 'prop_grand_horizon';
    this.propertyPolicies.set(defaultProp, {
      propertyId: defaultProp,
      tenantId: 'tenant_grand_horizon',
      autonomyLevel: 2, // Default: Human-Confirmed
      shadowModeEnabled: false,
      maxAutoExecuteSpendUsd: 150.0,
      requireTwoPersonRuleForHighRisk: true,
      updatedAt: '2026-11-18T00:00:00Z',
      updatedBy: 'system_init'
    });
  }

  public getPolicy(propertyId: string): PropertyAutonomyPolicyV2 {
    const existing = this.propertyPolicies.get(propertyId);
    if (existing) return existing;

    const newPolicy: PropertyAutonomyPolicyV2 = {
      propertyId,
      tenantId: 'tenant_grand_horizon',
      autonomyLevel: 2,
      shadowModeEnabled: false,
      maxAutoExecuteSpendUsd: 150.0,
      requireTwoPersonRuleForHighRisk: true,
      updatedAt: new Date().toISOString(),
      updatedBy: 'system_default'
    };
    this.propertyPolicies.set(propertyId, newPolicy);
    return newPolicy;
  }

  public updatePolicy(policy: PropertyAutonomyPolicyV2): void {
    this.propertyPolicies.set(policy.propertyId, policy);
  }

  /**
   * Activates a scoped emergency stop.
   * Scopes: GLOBAL, ORGANIZATION, PROPERTY, AGENT, TOOL_CATEGORY.
   * Responds instantaneously.
   */
  public triggerEmergencyStop(
    scope: EmergencyStopScopeV2,
    targetId: string,
    reason: string,
    activatedBy: string
  ): EmergencyStopRecordV2 {
    const stopId = `estop_${scope.toLowerCase()}_${targetId}_${Date.now()}`;
    const record: EmergencyStopRecordV2 = {
      stopId,
      scope,
      targetId,
      reason,
      activatedBy,
      activatedAt: new Date().toISOString(),
      isActive: true
    };
    this.emergencyStops.set(stopId, record);
    return record;
  }

  public releaseEmergencyStop(stopId: string, deactivatedBy: string): boolean {
    const record = this.emergencyStops.get(stopId);
    if (!record) return false;
    record.isActive = false;
    record.deactivatedBy = deactivatedBy;
    record.deactivatedAt = new Date().toISOString();
    return true;
  }

  /**
   * Evaluates if any active emergency stop blocks an action.
   * Checks GLOBAL, ORGANIZATION, PROPERTY, AGENT, and TOOL_CATEGORY scopes.
   */
  public isActionBlockedByEmergencyStop(
    propertyId: string,
    orgId: string,
    agentRole?: string,
    toolCategory?: string
  ): { isBlocked: boolean; stopRecord?: EmergencyStopRecordV2 } {
    for (const record of this.emergencyStops.values()) {
      if (!record.isActive) continue;

      if (record.scope === 'GLOBAL') {
        return { isBlocked: true, stopRecord: record };
      }
      if (record.scope === 'ORGANIZATION' && record.targetId === orgId) {
        return { isBlocked: true, stopRecord: record };
      }
      if (record.scope === 'PROPERTY' && record.targetId === propertyId) {
        return { isBlocked: true, stopRecord: record };
      }
      if (record.scope === 'AGENT' && agentRole && record.targetId === agentRole) {
        return { isBlocked: true, stopRecord: record };
      }
      if (record.scope === 'TOOL_CATEGORY' && toolCategory && record.targetId === toolCategory) {
        return { isBlocked: true, stopRecord: record };
      }
    }

    return { isBlocked: false };
  }

  /**
   * Enforces the Two-Person Rule.
   * INVARIANT: The user proposing an action cannot be the sole reviewer approving it.
   */
  public validateTwoPersonRule(initiatorUserId: string, reviewerUserId: string): { isValid: boolean; error?: string } {
    if (!initiatorUserId || !reviewerUserId) {
      return { isValid: false, error: 'Both initiator and reviewer identities are required for dual approval.' };
    }
    if (initiatorUserId === reviewerUserId) {
      return {
        isValid: false,
        error: `TWO_PERSON_RULE_VIOLATION: User '${initiatorUserId}' proposed this action and cannot self-approve.`
      };
    }
    return { isValid: true };
  }

  /**
   * Evaluates whether an action requires human review or can execute conditionally autonomously.
   */
  public evaluateExecutionEligibility(
    propertyId: string,
    riskTier: ActionRiskTierV2,
    estimatedCostUsd: number
  ): {
    canAutoExecute: boolean;
    reason: string;
    requiresTwoPersonRule: boolean;
    isShadowMode: boolean;
  } {
    const policy = this.getPolicy(propertyId);

    if (policy.shadowModeEnabled) {
      return {
        canAutoExecute: false,
        reason: 'Shadow mode is active: action logged for simulation; zero live PMS writes permitted.',
        requiresTwoPersonRule: false,
        isShadowMode: true
      };
    }

    if (policy.autonomyLevel <= 2) {
      return {
        canAutoExecute: false,
        reason: `Autonomy level is ${policy.autonomyLevel} (Human-Confirmed or lower). Human review is mandatory.`,
        requiresTwoPersonRule: riskTier === 'HIGH' || riskTier === 'CRITICAL',
        isShadowMode: false
      };
    }

    if (policy.autonomyLevel === 3) {
      if (riskTier === 'LOW' && estimatedCostUsd <= policy.maxAutoExecuteSpendUsd) {
        return {
          canAutoExecute: true,
          reason: 'Level 3 conditional autonomy: Low risk within budget threshold.',
          requiresTwoPersonRule: false,
          isShadowMode: false
        };
      }
      return {
        canAutoExecute: false,
        reason: `Level 3 requires human approval for ${riskTier} risk tier or spend > $${policy.maxAutoExecuteSpendUsd}.`,
        requiresTwoPersonRule: riskTier === 'HIGH' || riskTier === 'CRITICAL',
        isShadowMode: false
      };
    }

    if (policy.autonomyLevel === 4) {
      if (
        (riskTier === 'LOW' || riskTier === 'MEDIUM') &&
        estimatedCostUsd <= policy.maxAutoExecuteSpendUsd * 2
      ) {
        return {
          canAutoExecute: true,
          reason: 'Level 4 high autonomy: Low and Medium risk authorized.',
          requiresTwoPersonRule: false,
          isShadowMode: false
        };
      }
      return {
        canAutoExecute: false,
        reason: `Level 4 mandates dual human approval (Two-Person Rule) for ${riskTier} risk tier.`,
        requiresTwoPersonRule: true,
        isShadowMode: false
      };
    }

    return {
      canAutoExecute: false,
      reason: 'Unknown policy state; defaulting to safe human review requirement.',
      requiresTwoPersonRule: true,
      isShadowMode: false
    };
  }

  public getActiveEmergencyStops(): EmergencyStopRecordV2[] {
    return Array.from(this.emergencyStops.values()).filter(s => s.isActive);
  }
}

export const AutonomyControlPlaneV2 = new AutonomyControlPlaneV2Store();
