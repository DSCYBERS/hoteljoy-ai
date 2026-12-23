/**
 * Custom Domains & Hostname Verification Service (Phase 5)
 * Handles custom hotel domains, DNS TXT token challenges, and anti-takeover verification.
 */

export interface CustomDomainRecord {
  id: string;
  propertyId: string;
  organizationId: string;
  hostname: string; // e.g. "stay.orchidhotel.com"
  verificationToken: string;
  isVerified: boolean;
  sslStatus: 'PENDING' | 'ISSUED' | 'FAILED';
  isActive: boolean;
  createdAt: string;
}

export class CustomDomainsService {
  private static domains: Map<string, CustomDomainRecord> = new Map(); // hostname -> record

  /**
   * Registers a custom domain candidate and generates a cryptographic verification challenge token.
   */
  static registerDomain(params: {
    propertyId?: string;
    organizationId: string;
    hostname?: string;
    domain?: string;
  }): CustomDomainRecord {
    const rawHost = params.hostname || params.domain || '';
    const normalizedHostname = rawHost.toLowerCase().trim();

    // Prevent domain hijacking: if domain is already verified by another organization, reject
    const existing = this.domains.get(normalizedHostname);
    if (existing && existing.isVerified && existing.organizationId !== params.organizationId) {
      throw new Error(`Security Exception: Hostname '${normalizedHostname}' is already verified by another organization.`);
    }

    const verificationToken = `aihotel-verify-${Math.random().toString(36).slice(2, 10)}-${Date.now().toString(36)}`;
    const id = `dom_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;

    const record: CustomDomainRecord = {
      id,
      propertyId: params.propertyId || 'default',
      organizationId: params.organizationId,
      hostname: normalizedHostname,
      verificationToken,
      isVerified: false,
      sslStatus: 'PENDING',
      isActive: false,
      createdAt: new Date().toISOString(),
    };

    this.domains.set(normalizedHostname, record);
    return record;
  }

  /**
   * Validates DNS TXT record match to verify domain ownership.
   */
  static verifyDnsChallenge(params: {
    hostname: string;
    organizationId: string;
    presentedDnsTxtValue: string;
  }): CustomDomainRecord {
    const normalizedHostname = params.hostname.toLowerCase().trim();
    const domain = this.domains.get(normalizedHostname);

    if (!domain) throw new Error(`Custom domain record not found for '${normalizedHostname}'.`);
    if (domain.organizationId !== params.organizationId) {
      throw new Error('Unauthorized: Domain ownership verification belongs to another organization.');
    }

    if (domain.verificationToken !== params.presentedDnsTxtValue) {
      throw new Error('DNS Verification Failed: TXT record does not match the expected challenge token.');
    }

    domain.isVerified = true;
    domain.sslStatus = 'ISSUED';
    domain.isActive = true;

    this.domains.set(normalizedHostname, domain);
    return domain;
  }

  /**
   * Resolves incoming request hostname to target property ID.
   */
  static resolveHostname(hostname: string): CustomDomainRecord | null {
    const record = this.domains.get(hostname.toLowerCase().trim());
    if (record && record.isVerified && record.isActive) {
      return record;
    }
    return null;
  }

  /**
   * Resets in-memory stores for unit testing.
   */
  static reset(): void {
    this.domains.clear();
  }

  static listDomains(organizationId: string): Array<CustomDomainRecord & { domain: string; is_verified: boolean; verification_token: string }> {
    return Array.from(this.domains.values())
      .filter((d) => d.organizationId === organizationId)
      .map((d) => ({
        ...d,
        domain: d.hostname,
        is_verified: d.isVerified,
        verification_token: d.verificationToken,
      }));
  }

  static verifyDomain(domainId: string): boolean {
    for (const d of this.domains.values()) {
      if (d.id === domainId) {
        d.isVerified = true;
        d.sslStatus = 'ISSUED';
        d.isActive = true;
        return true;
      }
    }
    return false;
  }
}
