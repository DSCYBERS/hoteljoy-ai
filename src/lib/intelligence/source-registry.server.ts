/**
 * Phase 14: Canonical Source System Registry & Data Products
 * Catalogs authoritative hospitality source domains and versioned data product contracts.
 */

export interface SourceSystemRegistration {
  id: string;
  tenantId: string;
  systemCode: 'PMS' | 'POS' | 'GL' | 'WORKFORCE' | 'SMART_BUILDING' | 'OTA_HUB';
  systemName: string;
  owningTeam: string;
  isAuthoritative: boolean;
  createdAt: string;
}

export interface DataProductDefinition {
  id: string;
  tenantId: string;
  datasetId: string; // e.g. pms.reservations
  sourceSystemCode: 'PMS' | 'POS' | 'GL' | 'WORKFORCE' | 'SMART_BUILDING' | 'OTA_HUB';
  schemaVersion: number;
  classification: 'PUBLIC' | 'INTERNAL' | 'CONFIDENTIAL' | 'RESTRICTED' | 'HIGHLY_RESTRICTED';
  freshnessSLASeconds: number;
  retentionDays: number;
  isActive: boolean;
  createdAt: string;
}

export class SourceRegistryService {
  private systems: Map<string, SourceSystemRegistration> = new Map();
  private dataProducts: Map<string, DataProductDefinition> = new Map(); // key: datasetId

  public reset(): void {
    this.systems.clear();
    this.dataProducts.clear();
  }

  public registerSystem(params: {
    id: string;
    tenantId: string;
    systemCode: 'PMS' | 'POS' | 'GL' | 'WORKFORCE' | 'SMART_BUILDING' | 'OTA_HUB';
    systemName: string;
    owningTeam: string;
    isAuthoritative?: boolean;
  }): SourceSystemRegistration {
    const sys: SourceSystemRegistration = {
      id: params.id,
      tenantId: params.tenantId,
      systemCode: params.systemCode,
      systemName: params.systemName,
      owningTeam: params.owningTeam,
      isAuthoritative: params.isAuthoritative ?? true,
      createdAt: new Date().toISOString(),
    };
    this.systems.set(params.id, sys);
    return sys;
  }

  public getSystem(id: string): SourceSystemRegistration | undefined {
    return this.systems.get(id);
  }

  public listSystems(tenantId: string): SourceSystemRegistration[] {
    return Array.from(this.systems.values()).filter((s) => s.tenantId === tenantId);
  }

  public registerDataProduct(params: {
    id: string;
    tenantId: string;
    datasetId: string;
    sourceSystemCode: 'PMS' | 'POS' | 'GL' | 'WORKFORCE' | 'SMART_BUILDING' | 'OTA_HUB';
    schemaVersion?: number;
    classification?: 'PUBLIC' | 'INTERNAL' | 'CONFIDENTIAL' | 'RESTRICTED' | 'HIGHLY_RESTRICTED';
    freshnessSLASeconds?: number;
    retentionDays?: number;
  }): DataProductDefinition {
    const prod: DataProductDefinition = {
      id: params.id,
      tenantId: params.tenantId,
      datasetId: params.datasetId,
      sourceSystemCode: params.sourceSystemCode,
      schemaVersion: params.schemaVersion || 1,
      classification: params.classification || 'INTERNAL',
      freshnessSLASeconds: params.freshnessSLASeconds || 300,
      retentionDays: params.retentionDays || 2555,
      isActive: true,
      createdAt: new Date().toISOString(),
    };
    this.dataProducts.set(params.datasetId, prod);
    return prod;
  }

  public getDataProduct(datasetId: string): DataProductDefinition | undefined {
    return this.dataProducts.get(datasetId);
  }
}

export const sourceRegistryService = new SourceRegistryService();
