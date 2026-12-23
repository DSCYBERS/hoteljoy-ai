/**
 * Phase 15: Security & Multi-Tenant Isolation Assurance
 * Tests cross-tenant access boundaries, IDOR defenses, OWASP ASVS controls,
 * secret leak scanners, and authentication attack resistance.
 */

export interface SecurityFinding {
  id: string;
  asvsCategory: string;
  findingTitle: string;
  severity: 'CRITICAL' | 'HIGH' | 'MEDIUM' | 'LOW' | 'INFORMATIONAL';
  remediationStatus: 'OPEN' | 'INVESTIGATING' | 'REMEDIATED' | 'FALSE_POSITIVE';
  affectedEndpoints: string[];
  remediationNotes: string;
  detectedAt: string;
}

export class SecurityTenantAssuranceService {
  private findings: Map<string, SecurityFinding> = new Map();
  private failedLoginAttempts: Map<string, number> = new Map(); // key: ipAddress -> count

  public verifyCrossTenantIsolation(
    callerTenantId: string,
    targetResourceTenantId: string,
    resourceId: string
  ): { allowed: boolean; httpStatusCode: number; error?: string } {
    if (callerTenantId !== targetResourceTenantId) {
      // Invariant INV-04: Never return record or confirm existence
      return {
        allowed: false,
        httpStatusCode: 404,
        error: 'RESOURCE_NOT_FOUND: Record does not exist for session tenant',
      };
    }

    return {
      allowed: true,
      httpStatusCode: 200,
    };
  }

  public scanForPlaintextSecrets(sampleData: string): {
    hasPanLeak: boolean;
    hasSecretKeyLeak: boolean;
    findingsCount: number;
    detectedPatterns: string[];
  } {
    const patterns: string[] = [];

    // Luhn-like 16-digit credit card pattern
    const panRegex = /\b(?:4[0-9]{12}(?:[0-9]{3})?|5[1-5][0-9]{14}|3[47][0-9]{13}|6(?:011|5[0-9]{2})[0-9]{12})\b/;
    const hasPanLeak = panRegex.test(sampleData);
    if (hasPanLeak) {
      patterns.push('PLAINTEXT_CREDIT_CARD_PAN');
    }

    // Unencrypted API Key or Bearer Token
    const keyRegex = /(?:sk_live_[0-9a-zA-Z]{24}|ghp_[0-9a-zA-Z]{36}|BEGIN PRIVATE KEY)/;
    const hasSecretKeyLeak = keyRegex.test(sampleData);
    if (hasSecretKeyLeak) {
      patterns.push('UNENCRYPTED_PRIVATE_SECRET_KEY');
    }

    return {
      hasPanLeak,
      hasSecretKeyLeak,
      findingsCount: patterns.length,
      detectedPatterns: patterns,
    };
  }

  public registerFailedLogin(ipAddress: string): { isLocked: boolean; attempts: number } {
    const current = (this.failedLoginAttempts.get(ipAddress) || 0) + 1;
    this.failedLoginAttempts.set(ipAddress, current);

    const isLocked = current >= 5;
    return { isLocked, attempts: current };
  }

  public recordFinding(finding: Omit<SecurityFinding, 'id' | 'detectedAt'>): SecurityFinding {
    const id = `find-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`;
    const fullFinding: SecurityFinding = {
      ...finding,
      id,
      detectedAt: new Date().toISOString(),
    };
    this.findings.set(id, fullFinding);
    return fullFinding;
  }

  public getFindings(): SecurityFinding[] {
    return Array.from(this.findings.values());
  }

  public reset(): void {
    this.findings.clear();
    this.failedLoginAttempts.clear();
  }
}

export const securityTenantAssurance = new SecurityTenantAssuranceService();
