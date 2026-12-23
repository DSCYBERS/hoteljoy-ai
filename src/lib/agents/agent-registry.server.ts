/**
 * Phase 19: Agent Definition & Version Registry Server
 * 
 * Manages agent identity, versioned manifests, property deployments, and lifecycle states.
 * Enforces version immutability and multi-tenant isolation.
 */

export type PublisherClass = 'FIRST_PARTY' | 'HOTEL_OPERATOR' | 'ENTERPRISE_GROUP' | 'VERIFIED_DEVELOPER';

export type AgentDepartment = 'FRONT_DESK' | 'HOUSEKEEPING' | 'MAINTENANCE' | 'REVENUE' | 'FINANCE' | 'GENERAL_OPS';

export type RiskTier = 'R0_READ_ONLY' | 'R1_PROPOSAL_ONLY' | 'R2_BOUNDED_ACTION' | 'R3_HIGH_IMPACT_APPROVAL' | 'R4_PROHIBITED';

export type AgentStatus =
  | 'DRAFT'
  | 'CONFIGURING'
  | 'VALIDATING'
  | 'SANDBOX_TESTING'
  | 'EVALUATION_REQUIRED'
  | 'SECURITY_REVIEW'
  | 'APPROVAL_PENDING'
  | 'APPROVED'
  | 'PILOT'
  | 'ACTIVE'
  | 'PAUSED'
  | 'SUSPENDED'
  | 'DEPRECATED'
  | 'RETIRED';

export interface AgentManifest {
  manifestVersion: '1.0';
  agentId: string;
  agentVersion: string;
  publisherId: string;
  displayName: string;
  description: string;
  businessPurpose: string;
  supportedRegions: string[];
  supportedModules: string[];
  modelProfile: {
    defaultModelId: string;
    fallbackModelId?: string;
    temperature: number;
    maxTokensPerRun: number;
  };
  systemInstructions: string;
  workflowDefinitionId?: string;
  requestedTools: string[];
  requestedDataClasses: ('PUBLIC' | 'OPERATIONAL' | 'GUEST_PII' | 'FINANCIAL' | 'STAFF_HR')[];
  prohibitedCapabilities: string[];
  riskTier: RiskTier;
  limits: {
    maxToolCalls: number;
    maxDelegationDepth: number;
    maxRunDurationSeconds: number;
    maxMonthlySpendMinorUnits: number;
  };
  humanApproval: {
    requiredForBusinessWrites: boolean;
    approvalExpirationMinutes?: number;
    authorizedRoles?: string[];
  };
}

export interface AgentDefinition {
  agentId: string;
  publisherId: string;
  publisherClass: PublisherClass;
  tenantId: string; // 'system' or tenant UUID
  allowedPropertyIds: string[];
  displayName: string;
  description: string;
  department: AgentDepartment;
  riskTier: RiskTier;
  currentVersion: string;
  status: AgentStatus;
  auditOwnerUserId: string;
  createdAt: string;
  updatedAt: string;
}

export interface AgentDeployment {
  deploymentId: string;
  agentId: string;
  version: string;
  tenantId: string;
  propertyId: string;
  status: 'ACTIVE' | 'PAUSED' | 'REVOKED' | 'SUSPENDED';
  grantedScopes: string[];
  approvedByUserId?: string;
  approvedAt?: string;
  expiresAt?: string;
  createdAt: string;
  updatedAt: string;
}

export class AgentRegistryService {
  private agents = new Map<string, AgentDefinition>();
  private versions = new Map<string, AgentManifest>(); // key: `${agentId}:${version}`
  private publishedVersions = new Set<string>(); // key: `${agentId}:${version}`
  private deployments = new Map<string, AgentDeployment>(); // key: `${agentId}:${tenantId}:${propertyId}`

  public createAgent(params: {
    agentId: string;
    publisherId: string;
    publisherClass: PublisherClass;
    tenantId: string;
    allowedPropertyIds?: string[];
    displayName: string;
    description: string;
    department: AgentDepartment;
    riskTier: RiskTier;
    initialVersion?: string;
    auditOwnerUserId: string;
  }): AgentDefinition {
    if (this.agents.has(params.agentId)) {
      throw new Error(`Duplicate Agent Registration: Agent ID ${params.agentId} already exists`);
    }

    const now = new Date().toISOString();
    const agent: AgentDefinition = {
      agentId: params.agentId,
      publisherId: params.publisherId,
      publisherClass: params.publisherClass,
      tenantId: params.tenantId,
      allowedPropertyIds: params.allowedPropertyIds ?? ['*'],
      displayName: params.displayName.trim(),
      description: params.description.trim(),
      department: params.department,
      riskTier: params.riskTier,
      currentVersion: params.initialVersion ?? '1.0.0',
      status: 'DRAFT',
      auditOwnerUserId: params.auditOwnerUserId,
      createdAt: now,
      updatedAt: now,
    };

    this.agents.set(agent.agentId, agent);
    return agent;
  }

  public registerManifest(manifest: AgentManifest): AgentManifest {
    const key = `${manifest.agentId}:${manifest.agentVersion}`;

    // Immutability Guard
    if (this.publishedVersions.has(key)) {
      throw new Error(`Immutability Violation: Version ${key} is published and cannot be modified. Create a new version.`);
    }

    if (!manifest.displayName || manifest.displayName.trim().length === 0) {
      throw new Error('Agent Manifest Validation Error: displayName is required');
    }

    if (manifest.requestedTools.includes('ota.ari.publish')) {
      throw new Error('Security Violation: Prohibited tool ota.ari.publish requested. First-Party OTA Channel Manager is strictly isolated.');
    }

    this.versions.set(key, manifest);
    return manifest;
  }

  public markVersionPublished(agentId: string, version: string): void {
    const key = `${agentId}:${version}`;
    if (!this.versions.has(key)) {
      throw new Error(`Cannot publish non-existent manifest version ${key}`);
    }
    this.publishedVersions.add(key);

    const agent = this.agents.get(agentId);
    if (agent) {
      agent.currentVersion = version;
      agent.status = 'APPROVED';
      agent.updatedAt = new Date().toISOString();
    }
  }

  public deployToProperty(params: {
    agentId: string;
    version: string;
    tenantId: string;
    propertyId: string;
    grantedScopes: string[];
    approvedByUserId?: string;
    expiresAt?: string;
  }): AgentDeployment {
    const agent = this.agents.get(params.agentId);
    if (!agent) {
      throw new Error(`Agent ${params.agentId} not found`);
    }

    // Tenant Isolation
    if (agent.tenantId !== 'system' && agent.tenantId !== params.tenantId) {
      throw new Error(`Cross-Tenant Isolation Violation: Agent ${params.agentId} is owned by tenant ${agent.tenantId}, cannot deploy to ${params.tenantId}`);
    }

    // Property Scoping
    if (!agent.allowedPropertyIds.includes('*') && !agent.allowedPropertyIds.includes(params.propertyId)) {
      throw new Error(`Property Scope Violation: Property ${params.propertyId} is not in allowedPropertyIds for agent ${params.agentId}`);
    }

    const key = `${params.agentId}:${params.tenantId}:${params.propertyId}`;
    const now = new Date().toISOString();

    const deployment: AgentDeployment = {
      deploymentId: `dep_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`,
      agentId: params.agentId,
      version: params.version,
      tenantId: params.tenantId,
      propertyId: params.propertyId,
      status: 'ACTIVE',
      grantedScopes: params.grantedScopes,
      approvedByUserId: params.approvedByUserId,
      approvedAt: now,
      expiresAt: params.expiresAt,
      createdAt: now,
      updatedAt: now,
    };

    this.deployments.set(key, deployment);
    return deployment;
  }

  public getDeployment(agentId: string, tenantId: string, propertyId: string): AgentDeployment | undefined {
    return this.deployments.get(`${agentId}:${tenantId}:${propertyId}`);
  }

  public getAgent(agentId: string): AgentDefinition | undefined {
    return this.agents.get(agentId);
  }

  public getManifest(agentId: string, version: string): AgentManifest | undefined {
    return this.versions.get(`${agentId}:${version}`);
  }

  public listAgents(tenantId?: string): AgentDefinition[] {
    const list = Array.from(this.agents.values());
    if (!tenantId) return list;
    return list.filter((a) => a.tenantId === 'system' || a.tenantId === tenantId);
  }

  public setAgentStatus(agentId: string, status: AgentStatus): AgentDefinition {
    const agent = this.agents.get(agentId);
    if (!agent) throw new Error(`Agent ${agentId} not found`);
    agent.status = status;
    agent.updatedAt = new Date().toISOString();
    return agent;
  }

  public clear(): void {
    this.agents.clear();
    this.versions.clear();
    this.publishedVersions.clear();
    this.deployments.clear();
  }
}

export const agentRegistry = new AgentRegistryService();
