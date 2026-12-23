/**
 * Phase 16: Tenant Provisioning Orchestrator & Lifecycle Engine
 * Implements the deterministic 15-state tenant lifecycle and idempotent resource provisioning.
 */

export type TenantLifecycleState =
  | 'LEAD_PROSPECT'
  | 'EVALUATION_TRIAL'
  | 'CONTRACT_NEGOTIATION'
  | 'PROVISIONING_QUEUED'
  | 'PROVISIONING_ACTIVE'
  | 'ONBOARDING_IN_PROGRESS'
  | 'PHASE15_GATE_VERIFYING'
  | 'LIVE_OPERATIONAL'
  | 'ACTIVE_HEALTHY'
  | 'UNDER_SUPERVISION'
  | 'PAYMENT_DELINQUENT'
  | 'SUSPENDED_GRACE'
  | 'FROZEN_RESTRICTED'
  | 'OFFBOARDING_SCHEDULED'
  | 'TERMINATED_ARCHIVED';

export type TenantTier = 'STANDARD' | 'PREMIUM' | 'ENTERPRISE';

export interface TenantLifecycleRecord {
  id: string;
  organizationId: string;
  tenantName: string;
  state: TenantLifecycleState;
  tier: TenantTier;
  primaryContact: {
    name: string;
    email: string;
    phone?: string;
  };
  billingStatus: 'CURRENT' | 'GRACE' | 'DELINQUENT' | 'FROZEN';
  auditHistory: Array<{
    fromState: TenantLifecycleState;
    toState: TenantLifecycleState;
    changedAt: string;
    changedBy: string;
    reason: string;
  }>;
  createdAt: string;
  updatedAt: string;
}

export interface ProvisioningRequest {
  id: string;
  organizationId: string;
  requestedBy: string;
  tier: TenantTier;
  isolationMode: 'SCHEMA_ISOLATED' | 'DEDICATED_DATABASE';
  targetRegion: string;
  status: 'QUEUED' | 'PROVISIONING' | 'COMPLETED' | 'FAILED';
  idempotencyKey: string;
  allocatedResources: {
    schemaName?: string;
    queuePartitionId?: string;
    kmsKeyId?: string;
    dedicatedDbEndpoint?: string;
  };
  errorMessage?: string;
  createdAt: string;
  completedAt?: string;
}

const VALID_TRANSITIONS: Record<TenantLifecycleState, TenantLifecycleState[]> = {
  LEAD_PROSPECT: ['EVALUATION_TRIAL', 'CONTRACT_NEGOTIATION', 'TERMINATED_ARCHIVED'],
  EVALUATION_TRIAL: ['CONTRACT_NEGOTIATION', 'TERMINATED_ARCHIVED'],
  CONTRACT_NEGOTIATION: ['PROVISIONING_QUEUED', 'TERMINATED_ARCHIVED'],
  PROVISIONING_QUEUED: ['PROVISIONING_ACTIVE', 'TERMINATED_ARCHIVED'],
  PROVISIONING_ACTIVE: ['ONBOARDING_IN_PROGRESS', 'TERMINATED_ARCHIVED'],
  ONBOARDING_IN_PROGRESS: ['PHASE15_GATE_VERIFYING', 'TERMINATED_ARCHIVED'],
  PHASE15_GATE_VERIFYING: ['LIVE_OPERATIONAL', 'ONBOARDING_IN_PROGRESS', 'TERMINATED_ARCHIVED'],
  LIVE_OPERATIONAL: ['ACTIVE_HEALTHY', 'UNDER_SUPERVISION', 'PAYMENT_DELINQUENT', 'OFFBOARDING_SCHEDULED'],
  ACTIVE_HEALTHY: ['UNDER_SUPERVISION', 'PAYMENT_DELINQUENT', 'OFFBOARDING_SCHEDULED'],
  UNDER_SUPERVISION: ['ACTIVE_HEALTHY', 'PAYMENT_DELINQUENT', 'OFFBOARDING_SCHEDULED'],
  PAYMENT_DELINQUENT: ['ACTIVE_HEALTHY', 'SUSPENDED_GRACE', 'OFFBOARDING_SCHEDULED'],
  SUSPENDED_GRACE: ['ACTIVE_HEALTHY', 'FROZEN_RESTRICTED', 'OFFBOARDING_SCHEDULED'],
  FROZEN_RESTRICTED: ['ACTIVE_HEALTHY', 'OFFBOARDING_SCHEDULED', 'TERMINATED_ARCHIVED'],
  OFFBOARDING_SCHEDULED: ['TERMINATED_ARCHIVED'],
  TERMINATED_ARCHIVED: [],
};

class TenantProvisioningOrchestrator {
  private tenants = new Map<string, TenantLifecycleRecord>();
  private provisioningRequests = new Map<string, ProvisioningRequest>();
  private idempotencyRegistry = new Map<string, string>(); // idempotencyKey -> requestId

  public createTenant(params: {
    organizationId: string;
    tenantName: string;
    tier?: TenantTier;
    primaryContact: { name: string; email: string; phone?: string };
    initialState?: TenantLifecycleState;
  }): TenantLifecycleRecord {
    if (this.tenants.has(params.organizationId)) {
      throw new Error(`Tenant for organization ${params.organizationId} already exists`);
    }

    const state = params.initialState ?? 'LEAD_PROSPECT';
    const record: TenantLifecycleRecord = {
      id: `ten_${Math.random().toString(36).substring(2, 11)}`,
      organizationId: params.organizationId,
      tenantName: params.tenantName,
      tier: params.tier ?? 'STANDARD',
      primaryContact: params.primaryContact,
      state,
      billingStatus: 'CURRENT',
      auditHistory: [
        {
          fromState: state,
          toState: state,
          changedAt: new Date().toISOString(),
          changedBy: 'SYSTEM_CREATION',
          reason: 'Initial tenant record creation',
        },
      ],
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    this.tenants.set(params.organizationId, record);
    return record;
  }

  public getTenant(organizationId: string): TenantLifecycleRecord | null {
    return this.tenants.get(organizationId) || null;
  }

  public transitionState(params: {
    organizationId: string;
    toState: TenantLifecycleState;
    actorId: string;
    reason: string;
    bypassChecks?: boolean;
  }): TenantLifecycleRecord {
    const tenant = this.tenants.get(params.organizationId);
    if (!tenant) {
      throw new Error(`Tenant ${params.organizationId} not found`);
    }

    const allowed = VALID_TRANSITIONS[tenant.state] || [];
    if (!allowed.includes(params.toState) && !params.bypassChecks) {
      throw new Error(
        `Invalid lifecycle transition from ${tenant.state} to ${params.toState} for tenant ${params.organizationId}`
      );
    }

    // Guard: Cannot jump directly to LIVE_OPERATIONAL without coming through PHASE15_GATE_VERIFYING
    if (params.toState === 'LIVE_OPERATIONAL' && tenant.state !== 'PHASE15_GATE_VERIFYING' && !params.bypassChecks) {
      throw new Error(`Transition to LIVE_OPERATIONAL requires passing through PHASE15_GATE_VERIFYING`);
    }

    const fromState = tenant.state;
    tenant.state = params.toState;
    tenant.updatedAt = new Date().toISOString();
    tenant.auditHistory.push({
      fromState,
      toState: params.toState,
      changedAt: tenant.updatedAt,
      changedBy: params.actorId,
      reason: params.reason,
    });

    if (params.toState === 'FROZEN_RESTRICTED') {
      tenant.billingStatus = 'FROZEN';
    } else if (params.toState === 'PAYMENT_DELINQUENT') {
      tenant.billingStatus = 'DELINQUENT';
    } else if (params.toState === 'SUSPENDED_GRACE') {
      tenant.billingStatus = 'GRACE';
    } else if (['ACTIVE_HEALTHY', 'LIVE_OPERATIONAL'].includes(params.toState)) {
      tenant.billingStatus = 'CURRENT';
    }

    return tenant;
  }

  public submitProvisioningRequest(params: {
    organizationId: string;
    requestedBy: string;
    tier: TenantTier;
    targetRegion?: string;
    idempotencyKey: string;
  }): ProvisioningRequest {
    // Idempotency check
    if (this.idempotencyRegistry.has(params.idempotencyKey)) {
      const existingId = this.idempotencyRegistry.get(params.idempotencyKey)!;
      return this.provisioningRequests.get(existingId)!;
    }

    const tenant = this.tenants.get(params.organizationId);
    if (!tenant) {
      throw new Error(`Cannot provision resources: Organization ${params.organizationId} does not exist`);
    }

    const requestId = `req_${Math.random().toString(36).substring(2, 11)}`;
    const request: ProvisioningRequest = {
      id: requestId,
      organizationId: params.organizationId,
      requestedBy: params.requestedBy,
      tier: params.tier,
      isolationMode: params.tier === 'ENTERPRISE' ? 'DEDICATED_DATABASE' : 'SCHEMA_ISOLATED',
      targetRegion: params.targetRegion ?? 'US_EAST',
      status: 'QUEUED',
      idempotencyKey: params.idempotencyKey,
      allocatedResources: {},
      createdAt: new Date().toISOString(),
    };

    this.provisioningRequests.set(requestId, request);
    this.idempotencyRegistry.set(params.idempotencyKey, requestId);
    return request;
  }

  public executeProvisioning(requestId: string): ProvisioningRequest {
    const req = this.provisioningRequests.get(requestId);
    if (!req) {
      throw new Error(`Provisioning request ${requestId} not found`);
    }

    req.status = 'PROVISIONING';
    const orgSuffix = req.organizationId.replace(/[^a-zA-Z0-9]/g, '').substring(0, 8);

    req.allocatedResources = {
      schemaName: `tenant_${orgSuffix}_prod`,
      queuePartitionId: `queue_${req.targetRegion.toLowerCase()}_${orgSuffix}`,
      kmsKeyId: `arn:aws:kms:${req.targetRegion.toLowerCase()}:123456789012:key/ten-${orgSuffix}`,
      ...(req.isolationMode === 'DEDICATED_DATABASE'
        ? { dedicatedDbEndpoint: `db-instance-${orgSuffix}.internal.hoteljoy.ai:5432` }
        : {}),
    };

    req.status = 'COMPLETED';
    req.completedAt = new Date().toISOString();

    // Auto transition tenant if in appropriate state
    const tenant = this.tenants.get(req.organizationId);
    if (tenant && ['CONTRACT_NEGOTIATION', 'PROVISIONING_QUEUED', 'PROVISIONING_ACTIVE'].includes(tenant.state)) {
      this.transitionState({
        organizationId: req.organizationId,
        toState: 'ONBOARDING_IN_PROGRESS',
        actorId: 'PROVISIONING_ORCHESTRATOR',
        reason: 'Automated infrastructure provisioning completed',
        bypassChecks: true,
      });
    }

    return req;
  }

  public reset(): void {
    this.tenants.clear();
    this.provisioningRequests.clear();
    this.idempotencyRegistry.clear();
  }
}

export const tenantProvisioningOrchestrator = new TenantProvisioningOrchestrator();
