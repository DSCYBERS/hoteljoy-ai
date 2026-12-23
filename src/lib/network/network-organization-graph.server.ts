import crypto from 'node:crypto';

export type NetworkParticipationTier = 'CORE' | 'STANDARD' | 'LIMITED' | 'OBSERVER';
export type NetworkParticipationStatus =
  | 'INVITED'
  | 'IDENTITY_REVIEW'
  | 'AUTHORITY_REVIEW'
  | 'AGREEMENT_PENDING'
  | 'APPROVED'
  | 'ACTIVE'
  | 'LIMITED'
  | 'SUSPENDED'
  | 'REVOKED'
  | 'EXPIRED';

export type RelationshipType =
  | 'COMMON_OWNERSHIP'
  | 'MANAGEMENT_AGREEMENT'
  | 'FRANCHISE_RELATIONSHIP'
  | 'SHARED_SERVICES_AGREEMENT'
  | 'APPROVED_INTERNAL_GROUP'
  | 'LIMITED_COLLABORATION_AGREEMENT';

export interface NetworkDefinition {
  id: string;
  networkCode: string;
  name: string;
  governingOrganizationId: string;
  governingLegalEntityId: string;
  headquartersRegion: string;
  defaultCurrency: string;
  status: 'ACTIVE' | 'SUSPENDED' | 'DECOMMISSIONED';
  createdAt: string;
}

export interface NetworkParticipation {
  id: string;
  networkId: string;
  propertyId: string;
  tenantId: string;
  legalEntityId: string;
  participationTier: NetworkParticipationTier;
  status: NetworkParticipationStatus;
  effectiveFrom: string;
  effectiveUntil?: string;
  approvedBy: string;
  createdAt: string;
  updatedAt: string;
  version: number;
}

export interface NetworkRelationship {
  id: string;
  networkId: string;
  sourcePropertyId: string;
  targetPropertyId: string;
  relationshipType: RelationshipType;
  legalContractRef: string;
  effectiveFrom: string;
  effectiveUntil?: string;
  status: 'ACTIVE' | 'SUSPENDED' | 'TERMINATED' | 'EXPIRED';
  createdAt: string;
  version: number;
}

export class NetworkOrganizationGraphService {
  private networks = new Map<string, NetworkDefinition>();
  private participations = new Map<string, NetworkParticipation>(); // key: `${networkId}:${propertyId}`
  private relationships = new Map<string, NetworkRelationship>(); // key: id
  private relationshipHistory: Array<NetworkRelationship & { archivedAt: string }> = [];

  public createNetwork(def: Omit<NetworkDefinition, 'id' | 'createdAt'> & { id?: string }): NetworkDefinition {
    // Check duplicate code
    for (const net of this.networks.values()) {
      if (net.networkCode === def.networkCode) {
        throw new Error(`Network code ${def.networkCode} already exists.`);
      }
    }

    const network: NetworkDefinition = {
      ...def,
      id: def.id || `net_${crypto.randomUUID()}`,
      createdAt: new Date().toISOString(),
    };
    this.networks.set(network.id, network);
    return network;
  }

  public getNetwork(networkIdOrCode: string): NetworkDefinition | undefined {
    const byId = this.networks.get(networkIdOrCode);
    if (byId) return byId;
    for (const net of this.networks.values()) {
      if (net.networkCode === networkIdOrCode || net.id === networkIdOrCode) {
        return net;
      }
    }
    return undefined;
  }

  public registerParticipation(params: {
    networkId: string;
    propertyId: string;
    tenantId: string;
    legalEntityId: string;
    participationTier?: NetworkParticipationTier;
    status?: NetworkParticipationStatus;
    effectiveFrom?: string;
    effectiveUntil?: string;
    approvedBy: string;
  }): NetworkParticipation {
    const network = this.networks.get(params.networkId);
    if (!network) {
      throw new Error(`Network ${params.networkId} not found.`);
    }

    const key = `${params.networkId}:${params.propertyId}`;
    if (this.participations.has(key)) {
      throw new Error(`Property ${params.propertyId} already registered in network ${params.networkId}.`);
    }

    const participation: NetworkParticipation = {
      id: `part_${crypto.randomUUID()}`,
      networkId: params.networkId,
      propertyId: params.propertyId,
      tenantId: params.tenantId,
      legalEntityId: params.legalEntityId,
      participationTier: params.participationTier || 'STANDARD',
      status: params.status || 'ACTIVE',
      effectiveFrom: params.effectiveFrom || new Date().toISOString(),
      effectiveUntil: params.effectiveUntil,
      approvedBy: params.approvedBy,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      version: 1,
    };

    this.participations.set(key, participation);
    return participation;
  }

  public getParticipation(networkId: string, propertyId: string): NetworkParticipation | undefined {
    return this.participations.get(`${networkId}:${propertyId}`);
  }

  public updateParticipationStatus(
    networkId: string,
    propertyId: string,
    newStatus: NetworkParticipationStatus
  ): NetworkParticipation {
    const key = `${networkId}:${propertyId}`;
    const p = this.participations.get(key);
    if (!p) {
      throw new Error(`Participation not found for property ${propertyId} in network ${networkId}`);
    }

    p.status = newStatus;
    p.updatedAt = new Date().toISOString();
    p.version += 1;
    this.participations.set(key, p);
    return p;
  }

  public establishRelationship(params: {
    networkId: string;
    sourcePropertyId: string;
    targetPropertyId: string;
    relationshipType: RelationshipType;
    legalContractRef: string;
    effectiveFrom?: string;
    effectiveUntil?: string;
    status?: 'ACTIVE' | 'SUSPENDED' | 'TERMINATED' | 'EXPIRED';
  }): NetworkRelationship {
    // Check both properties participate in network
    const p1 = this.getParticipation(params.networkId, params.sourcePropertyId);
    const p2 = this.getParticipation(params.networkId, params.targetPropertyId);
    if (!p1 || !p2) {
      throw new Error('Both properties must be registered participants in the network.');
    }

    // Check duplicate active relationship between these two
    for (const r of this.relationships.values()) {
      if (
        r.networkId === params.networkId &&
        r.sourcePropertyId === params.sourcePropertyId &&
        r.targetPropertyId === params.targetPropertyId &&
        r.relationshipType === params.relationshipType &&
        r.status === 'ACTIVE'
      ) {
        throw new Error(`Duplicate active relationship ${params.relationshipType} between properties.`);
      }
    }

    const rel: NetworkRelationship = {
      id: `rel_${crypto.randomUUID()}`,
      networkId: params.networkId,
      sourcePropertyId: params.sourcePropertyId,
      targetPropertyId: params.targetPropertyId,
      relationshipType: params.relationshipType,
      legalContractRef: params.legalContractRef,
      effectiveFrom: params.effectiveFrom || new Date().toISOString(),
      effectiveUntil: params.effectiveUntil,
      status: params.status || 'ACTIVE',
      createdAt: new Date().toISOString(),
      version: 1,
    };

    this.relationships.set(rel.id, rel);
    return rel;
  }

  public updateRelationship(id: string, updates: Partial<NetworkRelationship>): NetworkRelationship {
    const existing = this.relationships.get(id);
    if (!existing) {
      throw new Error(`Relationship ${id} not found.`);
    }

    // Archive current version to history
    this.relationshipHistory.push({
      ...existing,
      archivedAt: new Date().toISOString(),
    });

    const updated: NetworkRelationship = {
      ...existing,
      ...updates,
      version: existing.version + 1,
    };
    this.relationships.set(id, updated);
    return updated;
  }

  public getRelationship(id: string): NetworkRelationship | undefined {
    return this.relationships.get(id);
  }

  public getRelationshipHistory(id: string): Array<NetworkRelationship & { archivedAt: string }> {
    return this.relationshipHistory.filter((r) => r.id === id);
  }

  public findActiveRelationship(
    networkId: string,
    propA: string,
    propB: string
  ): NetworkRelationship | undefined {
    const now = new Date();
    for (const rel of this.relationships.values()) {
      if (
        rel.networkId === networkId &&
        ((rel.sourcePropertyId === propA && rel.targetPropertyId === propB) ||
          (rel.sourcePropertyId === propB && rel.targetPropertyId === propA)) &&
        rel.status === 'ACTIVE'
      ) {
        const from = new Date(rel.effectiveFrom);
        const until = rel.effectiveUntil ? new Date(rel.effectiveUntil) : null;
        if (now >= from && (!until || now <= until)) {
          return rel;
        }
      }
    }
    return undefined;
  }

  public listParticipations(networkId: string): NetworkParticipation[] {
    return Array.from(this.participations.values()).filter((p) => p.networkId === networkId);
  }

  public clearAll(): void {
    this.networks.clear();
    this.participations.clear();
    this.relationships.clear();
    this.relationshipHistory = [];
  }
}

export const networkOrganizationGraph = new NetworkOrganizationGraphService();
