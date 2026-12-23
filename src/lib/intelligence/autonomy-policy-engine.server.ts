/**
 * Phase 9 — Deterministic Autonomy Policy Engine
 * Server-enforced autonomy levels (0 to 4), emergency stop kill-switch & per-property rollout modes.
 */

export type AutonomyLevel = 0 | 1 | 2 | 3 | 4;

export type RolloutMode =
  | 'DISABLED'
  | 'READ_ONLY'
  | 'SIMULATION'
  | 'SHADOW'
  | 'APPROVAL_REQUIRED'
  | 'POLICY_AUTOMATED';

export type PolicyEvaluationOutcome = 'ALLOW' | 'REQUIRE_APPROVAL' | 'DENY' | 'EMERGENCY_STOPPED';

export interface PropertyPolicyConfig {
  propertyId: string;
  tenantId: string;
  rolloutMode: RolloutMode;
  emergencyStopActive: boolean;
  emergencyStopReason?: string;
  dailyExecutionBudget: number;
  executionsToday: number;
}

class AutonomyPolicyEngineStore {
  private propertyPolicies = new Map<string, PropertyPolicyConfig>();
  private globalEmergencyStop = false;
  private globalEmergencyReason?: string;

  public reset(): void {
    this.propertyPolicies.clear();
    this.globalEmergencyStop = false;
    this.globalEmergencyReason = undefined;
  }

  public getOrCreatePolicy(propertyId: string, tenantId = 'tenant_grand_horizon'): PropertyPolicyConfig {
    let policy = this.propertyPolicies.get(propertyId);
    if (!policy) {
      policy = {
        propertyId,
        tenantId,
        rolloutMode: 'APPROVAL_REQUIRED', // Safe default
        emergencyStopActive: false,
        dailyExecutionBudget: 50,
        executionsToday: 0
      };
      this.propertyPolicies.set(propertyId, policy);
    }
    return policy;
  }

  public setRolloutMode(propertyId: string, mode: RolloutMode): PropertyPolicyConfig {
    const policy = this.getOrCreatePolicy(propertyId);
    policy.rolloutMode = mode;
    return policy;
  }

  /**
   * Emergency Kill Switch (Global or Property Scoped)
   */
  public triggerEmergencyStop(params: { propertyId?: string; reason: string; operatorId: string }): void {
    if (params.propertyId) {
      const policy = this.getOrCreatePolicy(params.propertyId);
      policy.emergencyStopActive = true;
      policy.emergencyStopReason = params.reason;
    } else {
      this.globalEmergencyStop = true;
      this.globalEmergencyReason = params.reason;
    }
  }

  public resumeOperations(params: { propertyId?: string; operatorId: string }): void {
    if (params.propertyId) {
      const policy = this.getOrCreatePolicy(params.propertyId);
      policy.emergencyStopActive = false;
      policy.emergencyStopReason = undefined;
    } else {
      this.globalEmergencyStop = false;
      this.globalEmergencyReason = undefined;
    }
  }

  public isEmergencyStopActive(propertyId?: string): boolean {
    if (this.globalEmergencyStop) return true;
    if (propertyId) {
      const policy = this.propertyPolicies.get(propertyId);
      return policy?.emergencyStopActive ?? false;
    }
    return false;
  }

  /**
   * Evaluate whether an action can execute autonomously, needs approval, or is barred
   */
  public evaluateAction(params: {
    propertyId: string;
    agentName: string;
    actionType: string;
    isSensitive: boolean; // financial, cancellations, overrides
    requestedTier: AutonomyLevel;
  }): { outcome: PolicyEvaluationOutcome; reason: string } {
    if (this.isEmergencyStopActive(params.propertyId)) {
      return {
        outcome: 'EMERGENCY_STOPPED',
        reason: `Emergency stop active: ${this.globalEmergencyReason || 'Operational halt triggered.'}`
      };
    }

    const policy = this.getOrCreatePolicy(params.propertyId);

    // Rollout mode checks
    if (policy.rolloutMode === 'DISABLED' || policy.rolloutMode === 'READ_ONLY') {
      return {
        outcome: 'DENY',
        reason: `Property rollout mode is '${policy.rolloutMode}'. Automated writes are disabled.`
      };
    }

    if (policy.rolloutMode === 'SHADOW') {
      return {
        outcome: 'ALLOW',
        reason: 'Shadow mode: action recorded internally with zero production side effects.'
      };
    }

    // High-Risk sensitive operations strictly mandate human approval (Level 4)
    const sensitiveActions = [
      'publish_room_rates',
      'cancel_reservation',
      'issue_folio_refund',
      'unblock_safety_room',
      'modify_staff_credentials'
    ];

    if (params.isSensitive || sensitiveActions.includes(params.actionType) || params.requestedTier >= 4) {
      return {
        outcome: 'REQUIRE_APPROVAL',
        reason: `Operation '${params.actionType}' is classified as High-Risk (Level 4) and mandates human authorization.`
      };
    }

    // Property in APPROVAL_REQUIRED mode
    if (policy.rolloutMode === 'APPROVAL_REQUIRED') {
      return {
        outcome: 'REQUIRE_APPROVAL',
        reason: 'Property policy requires supervisor review for all operational proposals.'
      };
    }

    // POLICY_AUTOMATED mode (Level 3 low-risk tasks like room cleaning prioritization)
    if (policy.rolloutMode === 'POLICY_AUTOMATED') {
      if (policy.executionsToday >= policy.dailyExecutionBudget) {
        return {
          outcome: 'REQUIRE_APPROVAL',
          reason: `Daily execution budget (${policy.dailyExecutionBudget}) reached. Escalating to supervisor.`
        };
      }
      policy.executionsToday++;
      return {
        outcome: 'ALLOW',
        reason: 'Policy automated: low-risk operation within daily budget limits.'
      };
    }

    return { outcome: 'REQUIRE_APPROVAL', reason: 'Default-safe fallback to approval required.' };
  }
}

export const autonomyPolicyEngine = new AutonomyPolicyEngineStore();
