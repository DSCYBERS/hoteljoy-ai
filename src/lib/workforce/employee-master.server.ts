/**
 * Phase 13: Employee Master Data & Persona Separation
 * Legal Entity Relationships, Field-Level Access Masking & Multi-Property Assignments
 */

export interface EmployeePerson {
  id: string;
  tenantId: string;
  legalName: string;
  preferredName?: string;
  email: string;
  phone?: string;
  dateOfBirth?: string;
  nationalTaxIdEncrypted?: string;
  emergencyContact?: { name: string; relationship: string; phone: string };
  status: 'ACTIVE' | 'INACTIVE' | 'ARCHIVED';
  createdAt: string;
  updatedAt: string;
}

export type EmploymentStatus =
  | 'CANDIDATE'
  | 'OFFER_PENDING'
  | 'ONBOARDING'
  | 'ACTIVE'
  | 'ON_LEAVE'
  | 'SUSPENDED_UNDER_POLICY'
  | 'NOTICE_PERIOD'
  | 'OFFBOARDING'
  | 'SEPARATED'
  | 'ARCHIVED';

export type ContractType = 'FULL_TIME' | 'PART_TIME' | 'SEASONAL' | 'CONTRACTOR';

export interface EmploymentRelationship {
  id: string;
  tenantId: string;
  legalEntityId: string;
  employeePersonId: string;
  applicationUserId?: string;
  employmentStatus: EmploymentStatus;
  contractType: ContractType;
  baseHourlyRateCents: number;
  overtimeMultiplierBps: number; // e.g. 15000 = 1.5x
  startDate: string; // YYYY-MM-DD
  endDate?: string;
  noticePeriodDays: number;
  createdAt: string;
  updatedAt: string;
}

export interface PropertyAssignment {
  id: string;
  tenantId: string;
  propertyId: string;
  employmentId: string;
  isPrimary: boolean;
  startDate: string;
  endDate?: string;
  status: 'ACTIVE' | 'INACTIVE';
  createdAt: string;
}

export interface DepartmentAssignment {
  id: string;
  tenantId: string;
  propertyId: string;
  employmentId: string;
  department:
    | 'FRONT_DESK'
    | 'HOUSEKEEPING'
    | 'FOOD_AND_BEVERAGE'
    | 'KITCHEN'
    | 'MAINTENANCE'
    | 'ENGINEERING'
    | 'SECURITY'
    | 'SPA'
    | 'FINANCE'
    | 'HR'
    | 'MANAGEMENT';
  roleTitle: string;
  isSupervisor: boolean;
  createdAt: string;
}

export type AccessRoleTier = 'PEER' | 'MANAGER' | 'HR_ADMIN' | 'CONFIDENTIAL_PAYROLL';

export class EmployeeMasterService {
  private persons: Map<string, EmployeePerson> = new Map();
  private employments: Map<string, EmploymentRelationship> = new Map();
  private propertyAssignments: Map<string, PropertyAssignment> = new Map();
  private departmentAssignments: Map<string, DepartmentAssignment> = new Map();

  public reset(): void {
    this.persons.clear();
    this.employments.clear();
    this.propertyAssignments.clear();
    this.departmentAssignments.clear();
  }

  /**
   * Registers a natural employee person record.
   */
  public createPerson(params: {
    tenantId: string;
    legalName: string;
    preferredName?: string;
    email: string;
    phone?: string;
    dateOfBirth?: string;
    nationalTaxIdEncrypted?: string;
    emergencyContact?: { name: string; relationship: string; phone: string };
  }): EmployeePerson {
    const id = `person_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
    const now = new Date().toISOString();

    const person: EmployeePerson = {
      id,
      tenantId: params.tenantId,
      legalName: params.legalName,
      preferredName: params.preferredName,
      email: params.email.trim().toLowerCase(),
      phone: params.phone,
      dateOfBirth: params.dateOfBirth,
      nationalTaxIdEncrypted: params.nationalTaxIdEncrypted,
      emergencyContact: params.emergencyContact,
      status: 'ACTIVE',
      createdAt: now,
      updatedAt: now,
    };

    this.persons.set(id, person);
    return person;
  }

  public getPerson(personId: string): EmployeePerson | undefined {
    return this.persons.get(personId);
  }

  /**
   * Establishes a binding employment relationship with a legal entity.
   */
  public createEmployment(params: {
    tenantId: string;
    legalEntityId: string;
    employeePersonId: string;
    applicationUserId?: string;
    contractType?: ContractType;
    baseHourlyRateCents: number;
    overtimeMultiplierBps?: number;
    startDate: string;
    endDate?: string;
    noticePeriodDays?: number;
  }): EmploymentRelationship {
    const person = this.persons.get(params.employeePersonId);
    if (!person) {
      throw new Error(`Employee person not found: ${params.employeePersonId}`);
    }

    if (person.tenantId !== params.tenantId) {
      throw new Error('Cross-tenant employment creation rejected');
    }

    const id = `emp_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
    const now = new Date().toISOString();

    const employment: EmploymentRelationship = {
      id,
      tenantId: params.tenantId,
      legalEntityId: params.legalEntityId,
      employeePersonId: params.employeePersonId,
      applicationUserId: params.applicationUserId,
      employmentStatus: 'ACTIVE',
      contractType: params.contractType ?? 'FULL_TIME',
      baseHourlyRateCents: params.baseHourlyRateCents,
      overtimeMultiplierBps: params.overtimeMultiplierBps ?? 15000,
      startDate: params.startDate,
      endDate: params.endDate,
      noticePeriodDays: params.noticePeriodDays ?? 30,
      createdAt: now,
      updatedAt: now,
    };

    this.employments.set(id, employment);
    return employment;
  }

  public getEmployment(employmentId: string): EmploymentRelationship | undefined {
    return this.employments.get(employmentId);
  }

  /**
   * Assigns an employee to a property location.
   */
  public assignProperty(params: {
    tenantId: string;
    propertyId: string;
    employmentId: string;
    isPrimary?: boolean;
    startDate: string;
    endDate?: string;
  }): PropertyAssignment {
    const employment = this.employments.get(params.employmentId);
    if (!employment || employment.tenantId !== params.tenantId) {
      throw new Error('Unauthorized or invalid employment relationship');
    }

    const id = `prop_assign_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
    const assignment: PropertyAssignment = {
      id,
      tenantId: params.tenantId,
      propertyId: params.propertyId,
      employmentId: params.employmentId,
      isPrimary: params.isPrimary ?? true,
      startDate: params.startDate,
      endDate: params.endDate,
      status: 'ACTIVE',
      createdAt: new Date().toISOString(),
    };

    this.propertyAssignments.set(id, assignment);
    return assignment;
  }

  /**
   * Assigns an employee to a department role.
   */
  public assignDepartment(params: {
    tenantId: string;
    propertyId: string;
    employmentId: string;
    department: DepartmentAssignment['department'];
    roleTitle: string;
    isSupervisor?: boolean;
  }): DepartmentAssignment {
    const id = `dept_assign_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
    const assignment: DepartmentAssignment = {
      id,
      tenantId: params.tenantId,
      propertyId: params.propertyId,
      employmentId: params.employmentId,
      department: params.department,
      roleTitle: params.roleTitle,
      isSupervisor: params.isSupervisor ?? false,
      createdAt: new Date().toISOString(),
    };

    this.departmentAssignments.set(id, assignment);
    return assignment;
  }

  /**
   * Field-level masked access based on requesting role tier.
   */
  public getMaskedEmployeeProfile(params: {
    employmentId: string;
    requesterTenantId: string;
    requesterPropertyId?: string;
    roleTier: AccessRoleTier;
  }): Record<string, any> {
    const employment = this.employments.get(params.employmentId);
    if (!employment) {
      throw new Error(`Employment not found: ${params.employmentId}`);
    }

    // Cross-tenant protection
    if (employment.tenantId !== params.requesterTenantId) {
      throw new Error('Cross-tenant data access violation: Access Denied.');
    }

    const person = this.persons.get(employment.employeePersonId);
    if (!person) {
      throw new Error('Corrupted record: person missing');
    }

    // Property boundary check for managers
    if (params.roleTier === 'MANAGER' && params.requesterPropertyId) {
      const assigned = Array.from(this.propertyAssignments.values()).some(
        (p) =>
          p.employmentId === employment.id &&
          p.propertyId === params.requesterPropertyId &&
          p.status === 'ACTIVE'
      );
      if (!assigned) {
        throw new Error('Manager unauthorized for employee at another property');
      }
    }

    // Base Public view
    const profile: Record<string, any> = {
      id: employment.id,
      preferredName: person.preferredName || person.legalName,
      status: employment.employmentStatus,
      contractType: employment.contractType,
      startDate: employment.startDate,
    };

    // Manager View
    if (params.roleTier === 'MANAGER' || params.roleTier === 'HR_ADMIN' || params.roleTier === 'CONFIDENTIAL_PAYROLL') {
      profile.legalName = person.legalName;
      profile.email = person.email;
      profile.phone = person.phone;
      profile.emergencyContact = person.emergencyContact;
    }

    // HR Admin View
    if (params.roleTier === 'HR_ADMIN' || params.roleTier === 'CONFIDENTIAL_PAYROLL') {
      profile.dateOfBirth = person.dateOfBirth;
      profile.noticePeriodDays = employment.noticePeriodDays;
      profile.endDate = employment.endDate;
    }

    // Confidential Restricted View (Payroll / Compensation)
    if (params.roleTier === 'CONFIDENTIAL_PAYROLL') {
      profile.baseHourlyRateCents = employment.baseHourlyRateCents;
      profile.overtimeMultiplierBps = employment.overtimeMultiplierBps;
      profile.nationalTaxIdEncrypted = person.nationalTaxIdEncrypted;
    }

    return profile;
  }

  public listPropertyAssignments(employmentId: string): PropertyAssignment[] {
    return Array.from(this.propertyAssignments.values()).filter(
      (p) => p.employmentId === employmentId && p.status === 'ACTIVE'
    );
  }

  public listDepartmentAssignments(employmentId: string): DepartmentAssignment[] {
    return Array.from(this.departmentAssignments.values()).filter(
      (d) => d.employmentId === employmentId
    );
  }
}

export const employeeMasterService = new EmployeeMasterService();
