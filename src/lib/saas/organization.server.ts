/**
 * Enterprise Multi-Property Organization & Brand Service (Phase 5)
 * Manages platform tenants, brands, properties, and strict multi-property access boundaries.
 */

export interface Organization {
  id: string;
  name: string;
  slug: string;
  ownerUserId: string;
  createdAt: string;
}

export interface Brand {
  id: string;
  organizationId: string;
  name: string;
  slug: string;
  logoUrl?: string;
  brandColors: { primary: string; secondary: string };
  createdAt: string;
}

export interface PropertyBrandMembership {
  propertyId: string;
  brandId: string;
  organizationId: string;
  joinedAt: string;
}

export type UserRoleScope =
  | 'PLATFORM_ADMIN'
  | 'ORGANIZATION_OWNER'
  | 'BRAND_ADMIN'
  | 'REGIONAL_DIRECTOR'
  | 'GENERAL_MANAGER'
  | 'RESERVATIONS_MANAGER'
  | 'FRONT_DESK_AGENT'
  | 'GUEST';

export interface UserRoleAssignment {
  userId: string;
  organizationId: string;
  role: UserRoleScope;
  propertyId?: string; // If undefined, applies across organization or brand
  brandId?: string;
}

export class OrganizationService {
  private static organizations: Map<string, Organization> = new Map();
  private static brands: Map<string, Brand> = new Map();
  private static memberships: Map<string, PropertyBrandMembership> = new Map(); // propertyId -> membership
  private static userRoles: UserRoleAssignment[] = [];

  /**
   * Registers a new tenant organization with idempotency.
   */
  static registerOrganization(params: {
    name: string;
    slug: string;
    ownerUserId: string;
    idempotencyKey?: string;
  }): Organization {
    const existing = Array.from(this.organizations.values()).find((o) => o.slug === params.slug);
    if (existing) {
      return existing; // Idempotent return
    }

    const id = `org_${params.slug.replace(/[^a-z0-9]/gi, '_').toLowerCase()}`;
    const org: Organization = {
      id,
      name: params.name,
      slug: params.slug,
      ownerUserId: params.ownerUserId,
      createdAt: new Date().toISOString(),
    };

    this.organizations.set(id, org);

    // Assign owner role
    this.userRoles.push({
      userId: params.ownerUserId,
      organizationId: id,
      role: 'ORGANIZATION_OWNER',
    });

    return org;
  }

  /**
   * Creates a brand under an organization.
   */
  static createBrand(params: {
    organizationId: string;
    name: string;
    slug: string;
    logoUrl?: string;
    brandColors?: { primary: string; secondary: string };
  }): Brand {
    const org = this.organizations.get(params.organizationId);
    if (!org) throw new Error(`Organization ${params.organizationId} not found.`);

    const id = `brd_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
    const brand: Brand = {
      id,
      organizationId: params.organizationId,
      name: params.name,
      slug: params.slug,
      logoUrl: params.logoUrl,
      brandColors: params.brandColors ?? { primary: '#1E3A8A', secondary: '#D97706' },
      createdAt: new Date().toISOString(),
    };

    this.brands.set(id, brand);
    return brand;
  }

  /**
   * Links a property to a brand and organization.
   */
  static assignPropertyToBrand(params: {
    propertyId: string;
    brandId: string;
    organizationId: string;
  }): PropertyBrandMembership {
    const brand = this.brands.get(params.brandId);
    if (!brand || brand.organizationId !== params.organizationId) {
      throw new Error('Brand does not belong to the target organization.');
    }

    const membership: PropertyBrandMembership = {
      propertyId: params.propertyId,
      brandId: params.brandId,
      organizationId: params.organizationId,
      joinedAt: new Date().toISOString(),
    };

    this.memberships.set(params.propertyId, membership);
    return membership;
  }

  /**
   * Enforces strict authorization preventing cross-tenant or cross-property access (BOLA protection).
   */
  static authorizePropertyAccess(params: {
    userId: string;
    targetOrganizationId: string;
    targetPropertyId: string;
    requiredRole?: UserRoleScope;
  }): boolean {
    const assignment = this.userRoles.find(
      (r) => r.userId === params.userId && r.organizationId === params.targetOrganizationId
    );

    if (!assignment) return false;

    // Organization owner has full access across all properties in their organization
    if (assignment.role === 'ORGANIZATION_OWNER' || assignment.role === 'PLATFORM_ADMIN') {
      return true;
    }

    // Property-scoped roles must match the exact target property
    if (assignment.propertyId) {
      return assignment.propertyId === params.targetPropertyId;
    }

    // Brand-scoped roles must match the brand the property belongs to
    if (assignment.brandId) {
      const membership = this.memberships.get(params.targetPropertyId);
      return membership?.brandId === assignment.brandId;
    }

    return false;
  }

  /**
   * Resets in-memory stores for unit testing.
   */
  static reset(): void {
    this.organizations.clear();
    this.brands.clear();
    this.memberships.clear();
    this.userRoles = [];
  }

  static createOrganization(params: { name: string; slug: string; contactEmail?: string; ownerUserId?: string }): Organization {
    return this.registerOrganization({
      name: params.name,
      slug: params.slug,
      ownerUserId: params.ownerUserId || 'usr_owner_default',
    });
  }

  static listOrganizations(): Organization[] {
    return Array.from(this.organizations.values());
  }

  static listBrands(organizationId: string): Brand[] {
    return Array.from(this.brands.values()).filter((b) => b.organizationId === organizationId);
  }

  static associatePropertyToBrand(params: { propertyId: string; brandId: string; organizationId: string }): PropertyBrandMembership {
    return this.assignPropertyToBrand(params);
  }

  static validatePropertyAccess(params: {
    userId: string;
    targetOrganizationId: string;
    targetPropertyId: string;
    requiredRole?: UserRoleScope;
  }): boolean {
    return this.authorizePropertyAccess(params);
  }
}
