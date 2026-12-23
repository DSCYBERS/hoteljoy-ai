/**
 * Phase 13 V2: Career Development Studio & Skills Qualification Graph
 * Verifiable credential lifecycle, hazardous task gating, and career progression plans.
 */

export type SkillVerificationStatus =
  | 'SELF_REPORTED'
  | 'TRAINED'
  | 'ASSESSED'
  | 'VERIFIED'
  | 'EXPIRED'
  | 'REVOKED';

export interface VerifiedQualification {
  id: string;
  tenantId: string;
  employeeId: string;
  skillCode: string; // e.g. HAZMAT_CHEMICAL_SAFETY, HVAC_EPA_608, HIGH_VOLTAGE_ELECTRICAL
  status: SkillVerificationStatus;
  credentialId?: string;
  issuingAuthority?: string;
  verifiedAt?: string;
  verifiedByUserId?: string;
  expiresAt?: string; // ISO
  createdAt: string;
}

export interface CareerDevelopmentPlan {
  id: string;
  tenantId: string;
  employeeId: string;
  targetRole: string;
  targetDepartment: string;
  currentQualifiedSkills: string[];
  requiredMissingSkills: string[];
  suggestedCourses: string[];
  status: 'DRAFT' | 'ACTIVE' | 'COMPLETED';
  createdAt: string;
  updatedAt: string;
}

export class CareerSkillsStudioService {
  private qualifications: Map<string, VerifiedQualification[]> = new Map(); // key: employeeId
  private careerPlans: Map<string, CareerDevelopmentPlan> = new Map(); // key: employeeId

  public reset(): void {
    this.qualifications.clear();
    this.careerPlans.clear();
  }

  public registerQualification(params: {
    id: string;
    tenantId: string;
    employeeId: string;
    skillCode: string;
    status: SkillVerificationStatus;
    credentialId?: string;
    issuingAuthority?: string;
    verifiedByUserId?: string;
    expiresAt?: string;
  }): VerifiedQualification {
    const qual: VerifiedQualification = {
      id: params.id,
      tenantId: params.tenantId,
      employeeId: params.employeeId,
      skillCode: params.skillCode,
      status: params.status,
      credentialId: params.credentialId,
      issuingAuthority: params.issuingAuthority,
      verifiedAt: params.status === 'VERIFIED' ? new Date().toISOString() : undefined,
      verifiedByUserId: params.verifiedByUserId,
      expiresAt: params.expiresAt,
      createdAt: new Date().toISOString(),
    };

    const list = this.qualifications.get(params.employeeId) || [];
    list.push(qual);
    this.qualifications.set(params.employeeId, list);
    return qual;
  }

  /**
   * Checks whether employee is actively qualified for a task.
   * INVARIANT: Expired or unverified credentials are strictly invalid.
   */
  public isWorkerQualified(employeeId: string, skillCode: string, timestamp: string = new Date().toISOString()): boolean {
    const list = this.qualifications.get(employeeId) || [];
    const targetTime = new Date(timestamp).getTime();

    return list.some((q) => {
      if (q.skillCode !== skillCode) return false;
      if (q.status !== 'VERIFIED') return false;
      if (q.expiresAt) {
        const expTime = new Date(q.expiresAt).getTime();
        if (targetTime > expTime) return false; // Expired!
      }
      return true;
    });
  }

  public getExpiringQualifications(tenantId: string, withinDays: number = 30): VerifiedQualification[] {
    const now = Date.now();
    const threshold = now + withinDays * 24 * 60 * 60 * 1000;
    const result: VerifiedQualification[] = [];

    for (const list of this.qualifications.values()) {
      for (const q of list) {
        if (q.tenantId === tenantId && q.status === 'VERIFIED' && q.expiresAt) {
          const exp = new Date(q.expiresAt).getTime();
          if (exp > now && exp <= threshold) {
            result.push(q);
          }
        }
      }
    }
    return result;
  }

  // --- Career Development Plans ---
  public createCareerPlan(params: {
    id: string;
    tenantId: string;
    employeeId: string;
    targetRole: string;
    targetDepartment: string;
    targetRoleRequiredSkills: string[];
  }): CareerDevelopmentPlan {
    const workerQuals = (this.qualifications.get(params.employeeId) || [])
      .filter((q) => q.status === 'VERIFIED')
      .map((q) => q.skillCode);

    const missing = params.targetRoleRequiredSkills.filter((s) => !workerQuals.includes(s));
    const courses = missing.map((m) => `Certification Course: ${m}`);

    const plan: CareerDevelopmentPlan = {
      id: params.id,
      tenantId: params.tenantId,
      employeeId: params.employeeId,
      targetRole: params.targetRole,
      targetDepartment: params.targetDepartment,
      currentQualifiedSkills: workerQuals,
      requiredMissingSkills: missing,
      suggestedCourses: courses,
      status: 'ACTIVE',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    this.careerPlans.set(params.employeeId, plan);
    return plan;
  }

  public getCareerPlan(employeeId: string): CareerDevelopmentPlan | undefined {
    return this.careerPlans.get(employeeId);
  }
}

export const careerSkillsStudio = new CareerSkillsStudioService();
