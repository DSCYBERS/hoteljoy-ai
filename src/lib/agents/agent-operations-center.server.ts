/**
 * Phase 19: Agent Operations Center & Emergency Kill Switches
 * 
 * Provides operations telemetry and multi-tier circuit breakers:
 * Global, Tenant, Property, Agent, Version, and Tool-level emergency kill switches.
 */

export type KillSwitchScope = 'GLOBAL_RUNTIME' | 'TENANT' | 'PROPERTY' | 'AGENT_TYPE' | 'AGENT_VERSION' | 'TOOL';

export interface KillSwitchRecord {
  id: string;
  scope: KillSwitchScope;
  targetId: string;
  reason: string;
  activatedByUserId: string;
  isActive: boolean;
  activatedAt: string;
}

export class AgentOperationsCenterService {
  private killSwitches = new Map<string, KillSwitchRecord>(); // key: `${scope}:${targetId}`
  private securityIncidents: Array<{ id: string; type: string; details: string; timestamp: string }> = [];

  public activateKillSwitch(params: {
    id: string;
    scope: KillSwitchScope;
    targetId: string;
    reason: string;
    activatedByUserId: string;
  }): KillSwitchRecord {
    const record: KillSwitchRecord = {
      id: params.id,
      scope: params.scope,
      targetId: params.targetId,
      reason: params.reason,
      activatedByUserId: params.activatedByUserId,
      isActive: true,
      activatedAt: new Date().toISOString(),
    };

    this.killSwitches.set(`${params.scope}:${params.targetId}`, record);
    return record;
  }

  public deactivateKillSwitch(scope: KillSwitchScope, targetId: string): void {
    const key = `${scope}:${targetId}`;
    const record = this.killSwitches.get(key);
    if (record) {
      record.isActive = false;
    }
  }

  public isExecutionBlocked(params: {
    tenantId?: string;
    propertyId?: string;
    agentId?: string;
    version?: string;
    toolId?: string;
  }): { blocked: boolean; scope?: KillSwitchScope; reason?: string } {
    // 1. Global Runtime
    const globalKey = 'GLOBAL_RUNTIME:ALL';
    const globalSwitch = this.killSwitches.get(globalKey);
    if (globalSwitch && globalSwitch.isActive) {
      return { blocked: true, scope: 'GLOBAL_RUNTIME', reason: globalSwitch.reason };
    }

    // 2. Tenant
    if (params.tenantId) {
      const sw = this.killSwitches.get(`TENANT:${params.tenantId}`);
      if (sw && sw.isActive) return { blocked: true, scope: 'TENANT', reason: sw.reason };
    }

    // 3. Property
    if (params.propertyId) {
      const sw = this.killSwitches.get(`PROPERTY:${params.propertyId}`);
      if (sw && sw.isActive) return { blocked: true, scope: 'PROPERTY', reason: sw.reason };
    }

    // 4. Agent Type
    if (params.agentId) {
      const sw = this.killSwitches.get(`AGENT_TYPE:${params.agentId}`);
      if (sw && sw.isActive) return { blocked: true, scope: 'AGENT_TYPE', reason: sw.reason };
    }

    // 5. Version
    if (params.agentId && params.version) {
      const sw = this.killSwitches.get(`AGENT_VERSION:${params.agentId}:${params.version}`);
      if (sw && sw.isActive) return { blocked: true, scope: 'AGENT_VERSION', reason: sw.reason };
    }

    // 6. Tool
    if (params.toolId) {
      const sw = this.killSwitches.get(`TOOL:${params.toolId}`);
      if (sw && sw.isActive) return { blocked: true, scope: 'TOOL', reason: sw.reason };
    }

    return { blocked: false };
  }

  public recordIncident(type: string, details: string): void {
    this.securityIncidents.push({
      id: `inc_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
      type,
      details,
      timestamp: new Date().toISOString(),
    });
  }

  public listActiveKillSwitches(): KillSwitchRecord[] {
    return Array.from(this.killSwitches.values()).filter((k) => k.isActive);
  }

  public getIncidents(): Array<{ id: string; type: string; details: string; timestamp: string }> {
    return [...this.securityIncidents];
  }

  public clear(): void {
    this.killSwitches.clear();
    this.securityIncidents = [];
  }
}

export const agentOperationsCenter = new AgentOperationsCenterService();
