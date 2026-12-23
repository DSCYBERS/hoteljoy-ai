/**
 * Phase 15: OTA Authority Transition & Cutover Controller
 * Manages the multi-step cutover from legacy channel managers to our
 * self-owned OTA Channel Manager, enforcing dual-publishing prevention fencing.
 */

export type CutoverStage =
  | 'AUDIT_MAPPINGS'
  | 'REQUEST_DISCONNECTION'
  | 'FENCING_PROBE'
  | 'FULL_SYNC_PUSH'
  | 'WEBHOOK_CUTOVER'
  | 'COMPLETED'
  | 'ROLLED_BACK';

export interface OtaCutoverPlan {
  id: string;
  tenantId: string;
  propertyId: string;
  channelKey: string;
  legacyChannelManager: string;
  cutoverStage: CutoverStage;
  isFencedSolePublisher: boolean;
  fencingProbeStatus: 'PENDING' | 'CLEAN_SOLE_PUBLISHER' | 'DUAL_PUBLISHING_ALERT';
  createdAt: string;
  updatedAt: string;
}

export class OtaCutoverControllerService {
  private cutoverPlans: Map<string, OtaCutoverPlan> = new Map();

  public createCutoverPlan(params: {
    tenantId: string;
    propertyId: string;
    channelKey: string;
    legacyChannelManager: string;
  }): OtaCutoverPlan {
    const id = `cutover-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`;
    const plan: OtaCutoverPlan = {
      id,
      tenantId: params.tenantId,
      propertyId: params.propertyId,
      channelKey: params.channelKey,
      legacyChannelManager: params.legacyChannelManager,
      cutoverStage: 'AUDIT_MAPPINGS',
      isFencedSolePublisher: false,
      fencingProbeStatus: 'PENDING',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    this.cutoverPlans.set(id, plan);
    return plan;
  }

  public executeFencingProbe(
    planId: string,
    foreignPublishersDetected: boolean
  ): { isClean: boolean; plan: OtaCutoverPlan } {
    const plan = this.cutoverPlans.get(planId);
    if (!plan) {
      throw new Error(`Cutover plan ${planId} not found`);
    }

    if (foreignPublishersDetected) {
      plan.fencingProbeStatus = 'DUAL_PUBLISHING_ALERT';
      plan.isFencedSolePublisher = false;
      plan.cutoverStage = 'FENCING_PROBE';
    } else {
      plan.fencingProbeStatus = 'CLEAN_SOLE_PUBLISHER';
      plan.isFencedSolePublisher = true;
      plan.cutoverStage = 'FULL_SYNC_PUSH';
    }

    plan.updatedAt = new Date().toISOString();
    this.cutoverPlans.set(planId, plan);
    return { isClean: !foreignPublishersDetected, plan };
  }

  public executeFullSyncPush(planId: string): { success: boolean; plan: OtaCutoverPlan; syncedDays: number } {
    const plan = this.cutoverPlans.get(planId);
    if (!plan) {
      throw new Error(`Cutover plan ${planId} not found`);
    }

    if (!plan.isFencedSolePublisher) {
      throw new Error('CUTOVER_BLOCKED: Cannot execute full sync push without verified sole-publisher fencing');
    }

    plan.cutoverStage = 'WEBHOOK_CUTOVER';
    plan.updatedAt = new Date().toISOString();
    this.cutoverPlans.set(planId, plan);

    return {
      success: true,
      plan,
      syncedDays: 365,
    };
  }

  public completeCutover(planId: string): OtaCutoverPlan {
    const plan = this.cutoverPlans.get(planId);
    if (!plan) {
      throw new Error(`Cutover plan ${planId} not found`);
    }

    plan.cutoverStage = 'COMPLETED';
    plan.updatedAt = new Date().toISOString();
    this.cutoverPlans.set(planId, plan);
    return plan;
  }

  public getPlan(planId: string): OtaCutoverPlan | undefined {
    return this.cutoverPlans.get(planId);
  }

  public reset(): void {
    this.cutoverPlans.clear();
  }
}

export const otaCutoverController = new OtaCutoverControllerService();
