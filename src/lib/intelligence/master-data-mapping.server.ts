/**
 * Phase 14 V2: Master Data Relationship & Multi-Entity Identity Mapping Engine
 * Maps canonical entities across Organization, Brand, Legal Entity, Property,
 * Building, Department, Cost Center, Channel, Rate Plan, and Room Type.
 * Prevents identity collisions and supports effective dates without mutating source systems.
 */

export type MasterEntityType =
  | 'ORGANIZATION'
  | 'BRAND'
  | 'LEGAL_ENTITY'
  | 'PROPERTY'
  | 'BUILDING'
  | 'DEPARTMENT'
  | 'COST_CENTER'
  | 'CHANNEL'
  | 'RATE_PLAN'
  | 'ROOM_TYPE';

export type MappingStatus = 'ACTIVE' | 'PENDING_REVIEW' | 'CONFLICT_DETECTED' | 'ARCHIVED';

export interface MasterDataMapping {
  id: string;
  tenantId: string;
  entityType: MasterEntityType;
  canonicalId: string;
  canonicalName: string;
  sourceSystem: 'PMS' | 'POS' | 'GL' | 'WORKFORCE' | 'OTA' | 'BUILDING_IOT';
  sourceEntityId: string;
  effectiveFrom: string; // ISO date
  effectiveTo?: string;   // ISO date
  status: MappingStatus;
  conflictReason?: string;
  metadata?: Record<string, any>;
}

export class MasterDataMappingService {
  private mappings: Map<string, MasterDataMapping> = new Map();

  public reset(): void {
    this.mappings.clear();
  }

  public registerMapping(params: {
    id: string;
    tenantId: string;
    entityType: MasterEntityType;
    canonicalId: string;
    canonicalName: string;
    sourceSystem: 'PMS' | 'POS' | 'GL' | 'WORKFORCE' | 'OTA' | 'BUILDING_IOT';
    sourceEntityId: string;
    effectiveFrom?: string;
    effectiveTo?: string;
    metadata?: Record<string, unknown>;
  }): MasterDataMapping {
    const effectiveFrom = params.effectiveFrom || new Date().toISOString();

    // Check for collisions: same sourceSystem & sourceEntityId mapping to a different canonicalId in the same tenant
    const existing = Array.from(this.mappings.values()).find(
      (m) =>
        m.tenantId === params.tenantId &&
        m.sourceSystem === params.sourceSystem &&
        m.sourceEntityId === params.sourceEntityId &&
        m.status === 'ACTIVE'
    );

    let status: MappingStatus = 'ACTIVE';
    let conflictReason: string | undefined = undefined;

    if (existing && existing.canonicalId !== params.canonicalId) {
      status = 'CONFLICT_DETECTED';
      conflictReason = `Collision detected: Source ID ${params.sourceEntityId} in ${params.sourceSystem} already mapped to canonical entity ${existing.canonicalId} (${existing.canonicalName}). Fuzzy merging blocked.`;
    }

    const mapping: MasterDataMapping = {
      id: params.id,
      tenantId: params.tenantId,
      entityType: params.entityType,
      canonicalId: params.canonicalId,
      canonicalName: params.canonicalName,
      sourceSystem: params.sourceSystem,
      sourceEntityId: params.sourceEntityId,
      effectiveFrom,
      effectiveTo: params.effectiveTo,
      status,
      conflictReason,
      metadata: params.metadata,
    };

    this.mappings.set(params.id, mapping);
    return mapping;
  }

  public resolveCanonicalId(
    tenantId: string,
    sourceSystem: 'PMS' | 'POS' | 'GL' | 'WORKFORCE' | 'OTA' | 'BUILDING_IOT',
    sourceEntityId: string,
    asOfDate?: string
  ): string | undefined {
    const targetDate = asOfDate || new Date().toISOString();

    const mapping = Array.from(this.mappings.values()).find((m) => {
      if (m.tenantId !== tenantId) return false;
      if (m.sourceSystem !== sourceSystem) return false;
      if (m.sourceEntityId !== sourceEntityId) return false;
      if (m.status !== 'ACTIVE') return false;

      // Temporal range check
      if (m.effectiveFrom > targetDate) return false;
      if (m.effectiveTo && m.effectiveTo < targetDate) return false;

      return true;
    });

    return mapping?.canonicalId;
  }

  public listMappings(tenantId: string, entityType?: MasterEntityType): MasterDataMapping[] {
    return Array.from(this.mappings.values()).filter((m) => {
      if (m.tenantId !== tenantId) return false;
      if (entityType && m.entityType !== entityType) return false;
      return true;
    });
  }
}

export const masterDataMappingService = new MasterDataMappingService();
