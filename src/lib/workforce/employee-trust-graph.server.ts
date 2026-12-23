/**
 * Phase 13 V2: Global Employee Trust Graph & Bi-temporal History
 * Manages legal employers, bi-temporal relationship versions, operational accommodations,
 * and zero-trust compensation masking.
 */

export interface LegalEmployer {
  id: string;
  tenantId: string;
  legalName: string;
  registrationNumber?: string;
  taxIdentifier?: string;
  countryCode: string;
  stateProvince?: string;
  defaultCurrency: string;
  createdAt: string;
  updatedAt: string;
}

export interface EmployeeRelationshipVersion {
  id: string;
  tenantId: string;
  employmentRelationshipId: string;
  personId: string;
  legalEmployerId: string;
  contractType: 'FULL_TIME' | 'PART_TIME' | 'CONTRACTOR' | 'CASUAL';
  payBasis: 'HOURLY' | 'SALARIED';
  baseRateMinorUnits: number; // in cents/paise
  currency: string;
  validFrom: string; // ISO string
  validTo?: string; // ISO string, null if currently active
  recordedAt: string;
  authorizingUserId: string;
  changeReason?: string;
}

export interface EmployeeAccommodation {
  id: string;
  tenantId: string;
  personId: string;
  restrictionCode: 'SEATED_ONLY' | 'NO_HEAVY_LIFTING' | 'NO_NIGHT_SHIFTS' | 'LIMITED_STANDING' | 'ERGONOMIC_DUTY';
  description: string;
  effectiveStart: string;
  effectiveEnd?: string;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

export class EmployeeTrustGraphService {
  private legalEmployers: Map<string, LegalEmployer> = new Map();
  private relationshipVersions: Map<string, EmployeeRelationshipVersion[]> = new Map(); // key: employmentRelationshipId
  private accommodations: Map<string, EmployeeAccommodation[]> = new Map(); // key: personId

  public reset(): void {
    this.legalEmployers.clear();
    this.relationshipVersions.clear();
    this.accommodations.clear();
  }

  // --- Legal Employers ---
  public createLegalEmployer(params: {
    id: string;
    tenantId: string;
    legalName: string;
    registrationNumber?: string;
    taxIdentifier?: string;
    countryCode?: string;
    stateProvince?: string;
    defaultCurrency?: string;
  }): LegalEmployer {
    const employer: LegalEmployer = {
      id: params.id,
      tenantId: params.tenantId,
      legalName: params.legalName,
      registrationNumber: params.registrationNumber,
      taxIdentifier: params.taxIdentifier,
      countryCode: params.countryCode || 'IN',
      stateProvince: params.stateProvince,
      defaultCurrency: params.defaultCurrency || 'INR',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    this.legalEmployers.set(params.id, employer);
    return employer;
  }

  public getLegalEmployer(id: string): LegalEmployer | undefined {
    return this.legalEmployers.get(id);
  }

  public listLegalEmployers(tenantId: string): LegalEmployer[] {
    return Array.from(this.legalEmployers.values()).filter((e) => e.tenantId === tenantId);
  }

  // --- Bi-temporal Relationship Versions ---
  public createRelationshipVersion(params: {
    id: string;
    tenantId: string;
    employmentRelationshipId: string;
    personId: string;
    legalEmployerId: string;
    contractType: 'FULL_TIME' | 'PART_TIME' | 'CONTRACTOR' | 'CASUAL';
    payBasis: 'HOURLY' | 'SALARIED';
    baseRateMinorUnits: number;
    currency?: string;
    validFrom: string;
    validTo?: string;
    authorizingUserId: string;
    changeReason?: string;
  }): EmployeeRelationshipVersion {
    const version: EmployeeRelationshipVersion = {
      id: params.id,
      tenantId: params.tenantId,
      employmentRelationshipId: params.employmentRelationshipId,
      personId: params.personId,
      legalEmployerId: params.legalEmployerId,
      contractType: params.contractType,
      payBasis: params.payBasis,
      baseRateMinorUnits: params.baseRateMinorUnits,
      currency: params.currency || 'INR',
      validFrom: params.validFrom,
      validTo: params.validTo,
      recordedAt: new Date().toISOString(),
      authorizingUserId: params.authorizingUserId,
      changeReason: params.changeReason,
    };

    const versions = this.relationshipVersions.get(params.employmentRelationshipId) || [];
    versions.push(version);
    // Sort versions by validFrom asc
    versions.sort((a, b) => new Date(a.validFrom).getTime() - new Date(b.validFrom).getTime());
    this.relationshipVersions.set(params.employmentRelationshipId, versions);

    return version;
  }

  /**
   * Retrieves the version effective at a given point in historical time.
   */
  public getRelationshipVersionAt(employmentRelationshipId: string, timestamp: string): EmployeeRelationshipVersion | undefined {
    const versions = this.relationshipVersions.get(employmentRelationshipId) || [];
    const targetTime = new Date(timestamp).getTime();

    return versions.find((v) => {
      const fromTime = new Date(v.validFrom).getTime();
      const toTime = v.validTo ? new Date(v.validTo).getTime() : Infinity;
      return targetTime >= fromTime && targetTime < toTime;
    });
  }

  // --- Operational Accommodations (Medical Isolation) ---
  public registerAccommodation(params: {
    id: string;
    tenantId: string;
    personId: string;
    restrictionCode: 'SEATED_ONLY' | 'NO_HEAVY_LIFTING' | 'NO_NIGHT_SHIFTS' | 'LIMITED_STANDING' | 'ERGONOMIC_DUTY';
    description: string;
    effectiveStart: string;
    effectiveEnd?: string;
  }): EmployeeAccommodation {
    const accommodation: EmployeeAccommodation = {
      id: params.id,
      tenantId: params.tenantId,
      personId: params.personId,
      restrictionCode: params.restrictionCode,
      description: params.description,
      effectiveStart: params.effectiveStart,
      effectiveEnd: params.effectiveEnd,
      isActive: true,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    const list = this.accommodations.get(params.personId) || [];
    list.push(accommodation);
    this.accommodations.set(params.personId, list);
    return accommodation;
  }

  /**
   * Returns active operational restrictions for a person at a given timestamp.
   * Note: Contains ONLY operational scheduling restrictions (e.g. SEATED_ONLY), never medical diagnosis.
   */
  public getActiveAccommodations(personId: string, timestamp: string = new Date().toISOString()): EmployeeAccommodation[] {
    const list = this.accommodations.get(personId) || [];
    const targetTime = new Date(timestamp).getTime();

    return list.filter((a) => {
      if (!a.isActive) return false;
      const start = new Date(a.effectiveStart).getTime();
      const end = a.effectiveEnd ? new Date(a.effectiveEnd).getTime() : Infinity;
      return targetTime >= start && targetTime <= end;
    });
  }

  // --- Zero-Trust Compensation Masking ---
  /**
   * Masks compensation fields for users who do not have HR_FINANCE_ADMIN privileges.
   */
  public maskCompensationForRole<T extends { baseRateMinorUnits?: number; baseSalaryCents?: number; hourlyRateCents?: number }>(
    userRole: string,
    record: T
  ): T {
    const privilegedRoles = ['HR_ADMIN', 'FINANCE_ADMIN', 'CORPORATE_PAYROLL', 'OWNER'];
    if (privilegedRoles.includes(userRole)) {
      return record;
    }

    const masked = { ...record };
    if ('baseRateMinorUnits' in masked) delete masked.baseRateMinorUnits;
    if ('baseSalaryCents' in masked) delete masked.baseSalaryCents;
    if ('hourlyRateCents' in masked) delete masked.hourlyRateCents;
    return masked;
  }
}

export const employeeTrustGraphService = new EmployeeTrustGraphService();
