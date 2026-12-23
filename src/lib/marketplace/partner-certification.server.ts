// AI HOTEL OS — PHASE 8
// Partner Certification Center: Contract Tests, Security Audits & Technical Approvals

export type PartnerCertificationState =
  | 'APPLICATION_SUBMITTED'
  | 'SECURITY_REVIEW'
  | 'CONTRACT_TESTING'
  | 'APPROVED'
  | 'REJECTED';

export interface PartnerCertificationRecord {
  id: string;
  appId: string;
  category: string;
  state: PartnerCertificationState;
  totalContractTests: number;
  passedTests: number;
  failedTests: number;
  certifiedAt?: string;
  rejectionReason?: string;
}

export class PartnerCertificationService {
  private static certifications: Map<string, PartnerCertificationRecord> = new Map();

  public static reset(): void {
    this.certifications.clear();
  }

  /**
   * Initiates partner certification review
   */
  public static startCertification(appId: string, category: string): PartnerCertificationRecord {
    const id = `cert_${appId}_${Date.now()}`;
    const cert: PartnerCertificationRecord = {
      id,
      appId,
      category,
      state: 'APPLICATION_SUBMITTED',
      totalContractTests: 15,
      passedTests: 0,
      failedTests: 0,
    };
    this.certifications.set(appId, cert);
    return cert;
  }

  /**
   * Executes automated contract testing suite
   */
  public static runContractTests(appId: string, passedCount: number): PartnerCertificationRecord {
    const cert = this.certifications.get(appId);
    if (!cert) throw new Error(`Certification record for app ${appId} not found.`);

    cert.state = 'CONTRACT_TESTING';
    cert.passedTests = passedCount;
    cert.failedTests = cert.totalContractTests - passedCount;

    if (cert.failedTests === 0) {
      cert.state = 'APPROVED';
      cert.certifiedAt = new Date().toISOString();
    } else {
      cert.state = 'REJECTED';
      cert.rejectionReason = `${cert.failedTests} contract tests failed.`;
    }

    return cert;
  }

  public static getCertification(appId: string): PartnerCertificationRecord | undefined {
    return this.certifications.get(appId);
  }
}
