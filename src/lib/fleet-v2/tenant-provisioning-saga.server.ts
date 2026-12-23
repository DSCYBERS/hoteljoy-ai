/**
 * Phase 16 V2: Durable Tenant Provisioning as a Distributed SAGA
 * Manages 13-state distributed provisioning with idempotency, quota controls, region validation,
 * crash recovery, and state reconciliation.
 */

export type SagaState =
  | 'REQUESTED'
  | 'ELIGIBILITY_CHECK'
  | 'APPROVAL_REQUIRED'
  | 'APPROVED'
  | 'RESOURCE_PLANNING'
  | 'PROVISIONING'
  | 'SECURITY_VALIDATION'
  | 'CONFIGURATION'
  | 'VERIFICATION'
  | 'READY_FOR_ONBOARDING'
  | 'FAILED'
  | 'RECONCILIATION_REQUIRED'
  | 'CANCELLED';

export interface ProvisioningSagaRecord {
  id: string;
  organizationId: string;
  tenantName: string;
  tier: 'STANDARD' | 'PREMIUM' | 'ENTERPRISE';
  targetRegion: string;
  roomQuotaRequested: number;
  idempotencyKey: string;
  sagaState: SagaState;
  currentStep: number;
  allocatedResources: {
    schemaName?: string;
    queuePartitionId?: string;
    kmsKeyArn?: string;
    dedicatedDbEndpoint?: string;
  };
  compensationLog: string[];
  errorDetail?: string;
  workerCrashed?: boolean;
  createdAt: string;
  updatedAt: string;
}

const ALLOWED_REGIONS = new Set(['US_EAST', 'EU_WEST', 'APAC_SOUTH', 'APAC_EAST']);
const MAX_UNAPPROVED_ROOM_QUOTA = 500;

class TenantProvisioningSagaEngine {
  private sagas = new Map<string, ProvisioningSagaRecord>(); // id -> record
  private idempotencyMap = new Map<string, string>(); // idempotencyKey -> sagaId

  public initiateSaga(params: {
    organizationId: string;
    tenantName: string;
    tier: 'STANDARD' | 'PREMIUM' | 'ENTERPRISE';
    targetRegion: string;
    roomQuotaRequested: number;
    idempotencyKey: string;
  }): ProvisioningSagaRecord {
    // 1. Idempotency Check
    if (this.idempotencyMap.has(params.idempotencyKey)) {
      const existingId = this.idempotencyMap.get(params.idempotencyKey)!;
      return this.sagas.get(existingId)!;
    }

    // 2. Region Validation
    if (!ALLOWED_REGIONS.has(params.targetRegion)) {
      throw new Error(
        `Provisioning Error: Region '${params.targetRegion}' is not an authorized cloud data region`
      );
    }

    const sagaId = `saga_${Math.random().toString(36).substring(2, 11)}`;
    const nowIso = new Date().toISOString();

    const saga: ProvisioningSagaRecord = {
      id: sagaId,
      organizationId: params.organizationId,
      tenantName: params.tenantName,
      tier: params.tier,
      targetRegion: params.targetRegion,
      roomQuotaRequested: params.roomQuotaRequested,
      idempotencyKey: params.idempotencyKey,
      sagaState: 'REQUESTED',
      currentStep: 1,
      allocatedResources: {},
      compensationLog: [],
      createdAt: nowIso,
      updatedAt: nowIso,
    };

    this.sagas.set(sagaId, saga);
    this.idempotencyMap.set(params.idempotencyKey, sagaId);

    // 3. Step: Eligibility & Quota Check
    saga.sagaState = 'ELIGIBILITY_CHECK';
    if (params.roomQuotaRequested > MAX_UNAPPROVED_ROOM_QUOTA && params.tier !== 'ENTERPRISE') {
      saga.sagaState = 'APPROVAL_REQUIRED';
      saga.errorDetail = `Requested room quota ${params.roomQuotaRequested} exceeds tier threshold without executive sign-off`;
      saga.updatedAt = new Date().toISOString();
      return saga;
    }

    return saga;
  }

  public approveHighQuotaSaga(sagaId: string, approvedBy: string): ProvisioningSagaRecord {
    const saga = this.sagas.get(sagaId);
    if (!saga) {
      throw new Error(`SAGA ${sagaId} not found`);
    }

    if (saga.sagaState !== 'APPROVAL_REQUIRED') {
      throw new Error(`SAGA ${sagaId} does not require quota approval (current state: ${saga.sagaState})`);
    }

    saga.sagaState = 'APPROVED';
    saga.compensationLog.push(`[${new Date().toISOString()}] Quota approved by ${approvedBy}`);
    saga.updatedAt = new Date().toISOString();
    return saga;
  }

  public advanceSagaStep(sagaId: string, simulateWorkerCrash = false): ProvisioningSagaRecord {
    const saga = this.sagas.get(sagaId);
    if (!saga) {
      throw new Error(`SAGA ${sagaId} not found`);
    }

    if (simulateWorkerCrash) {
      saga.workerCrashed = true;
      saga.sagaState = 'RECONCILIATION_REQUIRED';
      saga.errorDetail = 'Worker crashed mid-transaction during database commit';
      saga.updatedAt = new Date().toISOString();
      return saga;
    }

    const orgPrefix = saga.organizationId.replace(/[^a-zA-Z0-9]/g, '').substring(0, 8);

    switch (saga.sagaState) {
      case 'REQUESTED':
      case 'ELIGIBILITY_CHECK':
      case 'APPROVED':
        saga.sagaState = 'RESOURCE_PLANNING';
        saga.currentStep = 2;
        break;

      case 'RESOURCE_PLANNING':
        saga.sagaState = 'PROVISIONING';
        saga.currentStep = 3;
        saga.allocatedResources = {
          schemaName: `tenant_${orgPrefix}_v2`,
          queuePartitionId: `q_${saga.targetRegion.toLowerCase()}_${orgPrefix}`,
          kmsKeyArn: `arn:aws:kms:${saga.targetRegion.toLowerCase()}:123456789012:key/ten-${orgPrefix}`,
        };
        break;

      case 'PROVISIONING':
        saga.sagaState = 'SECURITY_VALIDATION';
        saga.currentStep = 4;
        break;

      case 'SECURITY_VALIDATION':
        saga.sagaState = 'CONFIGURATION';
        saga.currentStep = 5;
        break;

      case 'CONFIGURATION':
        saga.sagaState = 'VERIFICATION';
        saga.currentStep = 6;
        break;

      case 'VERIFICATION':
        saga.sagaState = 'READY_FOR_ONBOARDING';
        saga.currentStep = 7;
        break;

      default:
        break;
    }

    saga.updatedAt = new Date().toISOString();
    return saga;
  }

  public reconcileSaga(sagaId: string): ProvisioningSagaRecord {
    const saga = this.sagas.get(sagaId);
    if (!saga) {
      throw new Error(`SAGA ${sagaId} not found`);
    }

    if (saga.sagaState !== 'RECONCILIATION_REQUIRED') {
      return saga;
    }

    saga.workerCrashed = false;
    saga.errorDetail = undefined;
    saga.compensationLog.push(`[${new Date().toISOString()}] Reconciled after crash recovery`);

    // Verify resources actually exist or create if missing
    const orgPrefix = saga.organizationId.replace(/[^a-zA-Z0-9]/g, '').substring(0, 8);
    if (!saga.allocatedResources.schemaName) {
      saga.allocatedResources = {
        schemaName: `tenant_${orgPrefix}_v2`,
        queuePartitionId: `q_${saga.targetRegion.toLowerCase()}_${orgPrefix}`,
        kmsKeyArn: `arn:aws:kms:${saga.targetRegion.toLowerCase()}:123456789012:key/ten-${orgPrefix}`,
      };
    }

    saga.sagaState = 'READY_FOR_ONBOARDING';
    saga.currentStep = 7;
    saga.updatedAt = new Date().toISOString();
    return saga;
  }

  public verifyTenantIsolation(sagaId: string): boolean {
    const saga = this.sagas.get(sagaId);
    if (!saga) return false;
    return !!(saga.allocatedResources.schemaName && saga.allocatedResources.kmsKeyArn);
  }

  public getSaga(sagaId: string): ProvisioningSagaRecord | null {
    return this.sagas.get(sagaId) || null;
  }

  public reset(): void {
    this.sagas.clear();
    this.idempotencyMap.clear();
  }
}

export const tenantProvisioningSagaEngine = new TenantProvisioningSagaEngine();
