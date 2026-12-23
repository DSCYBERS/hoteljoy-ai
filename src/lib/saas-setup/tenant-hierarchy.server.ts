/**
 * Multi-Tier Tenant Hierarchy & Role Access Engine
 * 
 * Supports: Platform -> Reseller -> Organization -> Legal Entity -> Property.
 * Enforces strict role scopes with zero cross-tenant leakage.
 */

export type SaaSUserRole =
  | 'PLATFORM_ADMIN'
  | 'PLATFORM_SUPPORT'
  | 'RESELLER_OWNER'
  | 'RESELLER_OPERATOR'
  | 'HOTEL_ORGANIZATION_OWNER'
  | 'HOTEL_GENERAL_MANAGER'
  | 'PROPERTY_ADMIN'
  | 'FRONT_DESK'
  | 'REVENUE_MANAGER'
  | 'FINANCE_MANAGER'
  | 'HOUSEKEEPING_MANAGER'
  | 'MAINTENANCE_MANAGER'
  | 'READ_ONLY_AUDITOR'
  | 'GUEST';

export interface ResellerNode {
  resellerId: string;
  name: string;
  slug: string;
  customDomain?: string;
  commissionPct: number;
  managedOrganizationIds: string[];
}

export interface HotelOrganizationNode {
  organizationId: string;
  resellerId?: string;
  name: string;
  legalEntityIds: string[];
  propertyIds: string[];
}

export interface UserRoleAssignment {
  userId: string;
  userEmail: string;
  role: SaaSUserRole;
  scopeType: 'PLATFORM' | 'RESELLER' | 'ORGANIZATION' | 'PROPERTY';
  scopeId: string;
}

export class TenantHierarchyService {
  private resellers = new Map<string, ResellerNode>();
  private organizations = new Map<string, HotelOrganizationNode>();
  private roleAssignments = new Map<string, UserRoleAssignment[]>(); // userId -> assignments

  public registerReseller(params: {
    resellerId: string;
    name: string;
    slug: string;
    customDomain?: string;
    commissionPct?: number;
  }): ResellerNode {
    const node: ResellerNode = {
      resellerId: params.resellerId,
      name: params.name,
      slug: params.slug,
      customDomain: params.customDomain,
      commissionPct: params.commissionPct ?? 15.0,
      managedOrganizationIds: [],
    };
    this.resellers.set(params.resellerId, node);
    return node;
  }

  public registerOrganization(params: {
    organizationId: string;
    resellerId?: string;
    name: string;
  }): HotelOrganizationNode {
    if (params.resellerId && !this.resellers.has(params.resellerId)) {
      throw new Error(`Referenced reseller ${params.resellerId} does not exist.`);
    }

    const node: HotelOrganizationNode = {
      organizationId: params.organizationId,
      resellerId: params.resellerId,
      name: params.name,
      legalEntityIds: [],
      propertyIds: [],
    };

    this.organizations.set(params.organizationId, node);

    if (params.resellerId) {
      const reseller = this.resellers.get(params.resellerId)!;
      if (!reseller.managedOrganizationIds.includes(params.organizationId)) {
        reseller.managedOrganizationIds.push(params.organizationId);
      }
    }

    return node;
  }

  public attachPropertyToOrganization(organizationId: string, propertyId: string): void {
    const org = this.organizations.get(organizationId);
    if (!org) throw new Error(`Organization ${organizationId} not found.`);
    if (!org.propertyIds.includes(propertyId)) {
      org.propertyIds.push(propertyId);
    }
  }

  public assignUserRole(assignment: UserRoleAssignment): void {
    const current = this.roleAssignments.get(assignment.userId) || [];
    current.push(assignment);
    this.roleAssignments.set(assignment.userId, current);
  }

  /**
   * Evaluates whether a user is authorized for a specific resource & action.
   * Invariant: Resellers do NOT automatically gain unrestricted hotel financial ledger or guest PII access.
   */
  public isAuthorized(params: {
    userId: string;
    targetScopeType: 'PLATFORM' | 'RESELLER' | 'ORGANIZATION' | 'PROPERTY';
    targetScopeId: string;
    actionCategory: 'READ_OPERATIONS' | 'WRITE_OPERATIONS' | 'FINANCIAL_ACCESS' | 'GUEST_PII';
  }): boolean {
    const assignments = this.roleAssignments.get(params.userId) || [];

    for (const a of assignments) {
      if (a.role === 'PLATFORM_ADMIN') return true;

      // Reseller authority checks
      if (a.scopeType === 'RESELLER' && (a.role === 'RESELLER_OWNER' || a.role === 'RESELLER_OPERATOR')) {
        const reseller = this.resellers.get(a.scopeId);
        if (!reseller) continue;

        // If target is the reseller itself
        if (params.targetScopeType === 'RESELLER' && params.targetScopeId === a.scopeId) {
          return true;
        }

        // If target is an organization managed by this reseller
        if (params.targetScopeType === 'ORGANIZATION') {
          if (reseller.managedOrganizationIds.includes(params.targetScopeId)) {
            // CRITICAL INVARIANT: Resellers cannot view hotel financial ledger or guest PII without explicit grant
            if (params.actionCategory === 'FINANCIAL_ACCESS' || params.actionCategory === 'GUEST_PII') {
              return false; // Access denied by default
            }
            return true;
          }
        }
      }

      // Organization scope checks
      if (a.scopeType === 'ORGANIZATION' && a.scopeId === params.targetScopeId) {
        if (a.role === 'HOTEL_ORGANIZATION_OWNER' || a.role === 'HOTEL_GENERAL_MANAGER') {
          return true;
        }
      }

      // Property scope checks
      if (params.targetScopeType === 'PROPERTY') {
        if (a.scopeType === 'PROPERTY' && a.scopeId === params.targetScopeId) {
          return true;
        }
        if (a.scopeType === 'ORGANIZATION') {
          const org = this.organizations.get(a.scopeId);
          if (org && org.propertyIds.includes(params.targetScopeId)) {
            return true;
          }
        }
      }
    }

    return false;
  }

  public getOrganization(organizationId: string): HotelOrganizationNode | undefined {
    return this.organizations.get(organizationId);
  }

  public getReseller(resellerId: string): ResellerNode | undefined {
    return this.resellers.get(resellerId);
  }

  public reset(): void {
    this.resellers.clear();
    this.organizations.clear();
    this.roleAssignments.clear();
  }
}

export const tenantHierarchy = new TenantHierarchyService();
