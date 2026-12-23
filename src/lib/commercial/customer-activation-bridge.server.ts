/**
 * Phase 17: Customer Activation Bridge & Onboarding Handoff
 * Connects closed-won sales agreements to Phase 16 SAGA tenant provisioning.
 * Idempotent execution with strict Phase 15 launch gate preservation.
 */

import { tenantProvisioningSagaEngine } from '../fleet-v2/tenant-provisioning-saga.server';

export interface CommercialCustomerHandoff {
  handoffId: string;
  opportunityId: string;
  idempotencyKey: string;
  customerLegalEntity: string;
  contractId: string;
  approvedQuoteId: string;
  subscriptionTier: 'STANDARD' | 'PREMIUM' | 'ENTERPRISE';
  purchasedModules: string[];
  propertyCount: number;
  roomQuotaRequested: number;
  targetRegion: string;
  phase16SagaId?: string;
  status: 'PENDING_VALIDATION' | 'SUBMITTED_TO_PHASE16' | 'PROVISIONING_IN_PROGRESS' | 'ONBOARDING_ACCEPTED' | 'REJECTED';
  rejectionReason?: string;
  createdAt: string;
  updatedAt: string;
}

export class CustomerActivationBridge {
  private handoffs = new Map<string, CommercialCustomerHandoff>();
  private idempotencyIndex = new Map<string, string>(); // idempotencyKey -> handoffId

  public submitActivationHandoff(params: {
    handoffId: string;
    opportunityId: string;
    idempotencyKey: string;
    customerLegalEntity: string;
    contractId: string;
    approvedQuoteId: string;
    isContractFullyExecuted: boolean;
    subscriptionTier: 'STANDARD' | 'PREMIUM' | 'ENTERPRISE';
    purchasedModules: string[];
    propertyCount: number;
    roomQuotaRequested: number;
    targetRegion: string;
  }): CommercialCustomerHandoff {
    // 1. Idempotency Check
    if (this.idempotencyIndex.has(params.idempotencyKey)) {
      const existingId = this.idempotencyIndex.get(params.idempotencyKey)!;
      return this.handoffs.get(existingId)!;
    }

    // 2. Prerequisite Contract Validation
    if (!params.isContractFullyExecuted) {
      throw new Error(`Commercial Handoff Violation: Opportunity ${params.opportunityId} cannot be submitted for tenant provisioning without a FULLY_EXECUTED contract!`);
    }

    // 3. Initiate Phase 16 SAGA Provisioning
    const now = new Date().toISOString();
    const handoff: CommercialCustomerHandoff = {
      handoffId: params.handoffId,
      opportunityId: params.opportunityId,
      idempotencyKey: params.idempotencyKey,
      customerLegalEntity: params.customerLegalEntity.trim(),
      contractId: params.contractId,
      approvedQuoteId: params.approvedQuoteId,
      subscriptionTier: params.subscriptionTier,
      purchasedModules: params.purchasedModules,
      propertyCount: params.propertyCount,
      roomQuotaRequested: params.roomQuotaRequested,
      targetRegion: params.targetRegion,
      status: 'SUBMITTED_TO_PHASE16',
      createdAt: now,
      updatedAt: now,
    };

    try {
      const saga = tenantProvisioningSagaEngine.initiateSaga({
        organizationId: `org_${params.handoffId}`,
        tenantName: params.customerLegalEntity,
        tier: params.subscriptionTier,
        targetRegion: params.targetRegion,
        roomQuotaRequested: params.roomQuotaRequested,
        idempotencyKey: params.idempotencyKey,
      });

      handoff.phase16SagaId = saga.id;
      handoff.status = 'ONBOARDING_ACCEPTED';
    } catch (err: any) {
      handoff.status = 'REJECTED';
      handoff.rejectionReason = err?.message ?? 'Phase 16 SAGA Provisioning Failed';
    }

    this.handoffs.set(handoff.handoffId, handoff);
    this.idempotencyIndex.set(handoff.idempotencyKey, handoff.handoffId);
    return handoff;
  }

  public getHandoff(handoffId: string): CommercialCustomerHandoff | undefined {
    return this.handoffs.get(handoffId);
  }

  public clear(): void {
    this.handoffs.clear();
    this.idempotencyIndex.clear();
  }
}

export const customerActivationBridge = new CustomerActivationBridge();
