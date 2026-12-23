/**
 * Phase 13: Skills Registry, Certifications & Task Gating
 * Qualification Expiry Tracking, Safety Certifications & Operational Task Gating
 */

export interface SkillDefinition {
  id: string;
  tenantId: string;
  code: string;
  name: string;
  department: string;
  isMandatoryForSpecializedTasks: boolean;
  createdAt: string;
}

export interface EmployeeCertification {
  id: string;
  tenantId: string;
  employmentId: string;
  skillCode: string;
  certifiedAt: string; // YYYY-MM-DD
  expiresAt?: string; // YYYY-MM-DD
  verifiedBy: string;
  status: 'ACTIVE' | 'EXPIRED' | 'REVOKED';
  createdAt: string;
}

export class TrainingSkillsRegistryService {
  private skills: Map<string, SkillDefinition> = new Map();
  private certifications: Map<string, EmployeeCertification[]> = new Map(); // employmentId -> certs

  public reset(): void {
    this.skills.clear();
    this.certifications.clear();
  }

  /**
   * Registers a skill or certification definition.
   */
  public registerSkill(skill: Omit<SkillDefinition, 'id' | 'createdAt'>): SkillDefinition {
    const id = `skill_${skill.code.toLowerCase()}`;
    const def: SkillDefinition = {
      ...skill,
      id,
      createdAt: new Date().toISOString(),
    };
    this.skills.set(skill.code, def);
    return def;
  }

  /**
   * Certifies an employee with an active qualification and expiration date.
   */
  public certifyEmployee(params: {
    tenantId: string;
    employmentId: string;
    skillCode: string;
    certifiedAt: string;
    expiresAt?: string;
    verifiedBy: string;
  }): EmployeeCertification {
    const skill = this.skills.get(params.skillCode);
    if (!skill) {
      throw new Error(`Skill definition not found: ${params.skillCode}`);
    }

    const id = `cert_${params.employmentId}_${params.skillCode}`;
    const isExpired = params.expiresAt ? new Date(params.expiresAt).getTime() < Date.now() : false;

    const cert: EmployeeCertification = {
      id,
      tenantId: params.tenantId,
      employmentId: params.employmentId,
      skillCode: params.skillCode,
      certifiedAt: params.certifiedAt,
      expiresAt: params.expiresAt,
      verifiedBy: params.verifiedBy,
      status: isExpired ? 'EXPIRED' : 'ACTIVE',
      createdAt: new Date().toISOString(),
    };

    const list = this.certifications.get(params.employmentId) || [];
    const existingIdx = list.findIndex((c) => c.skillCode === params.skillCode);
    if (existingIdx !== -1) {
      list[existingIdx] = cert;
    } else {
      list.push(cert);
    }
    this.certifications.set(params.employmentId, list);
    return cert;
  }

  /**
   * Checks whether an employee holds an active (non-expired) certification.
   */
  public hasActiveCertification(employmentId: string, skillCode: string): boolean {
    const list = this.certifications.get(employmentId) || [];
    const cert = list.find((c) => c.skillCode === skillCode && c.status === 'ACTIVE');
    if (!cert) return false;

    if (cert.expiresAt && new Date(cert.expiresAt).getTime() < Date.now()) {
      cert.status = 'EXPIRED';
      return false;
    }
    return true;
  }

  /**
   * Gates operational task dispatch (Housekeeping chemical safety, Maintenance electrical/HVAC).
   */
  public gateTaskEligibility(params: {
    employmentId: string;
    requiredSkillCode: string;
    taskTitle: string;
  }): boolean {
    const isQualified = this.hasActiveCertification(params.employmentId, params.requiredSkillCode);
    if (!isQualified) {
      throw new Error(
        `Operational Task Gated: Employee lacks active required certification (${params.requiredSkillCode}) for task: "${params.taskTitle}". Assignment rejected.`
      );
    }
    return true;
  }

  public getCertifications(employmentId: string): EmployeeCertification[] {
    return this.certifications.get(employmentId) || [];
  }
}

export const trainingSkillsRegistry = new TrainingSkillsRegistryService();
