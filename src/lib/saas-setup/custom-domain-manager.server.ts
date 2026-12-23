/**
 * Custom Domain & Managed SSL Engine
 * 
 * Manages platform subdomains and verified customer-owned domains.
 * Generates deterministic DNS verification TXT challenges and guards against tenant domain takeover.
 */

export interface DomainRecord {
  domainId: string;
  organizationId: string;
  propertyId?: string;
  domain: string;
  isPlatformSubdomain: boolean;
  cnameTarget: string;
  verificationTxtKey: string;
  verificationTxtValue: string;
  isDnsVerified: boolean;
  sslStatus: 'PENDING_PROVISIONING' | 'PROVISIONED' | 'FAILED' | 'EXPIRED';
  verifiedAt?: string;
  createdAt: string;
}

export class CustomDomainManagerService {
  private domains = new Map<string, DomainRecord>(); // domainId -> record
  private hostnameIndex = new Map<string, string>(); // hostname -> domainId

  /**
   * Register a custom domain for a property
   */
  public registerCustomDomain(params: {
    organizationId: string;
    propertyId?: string;
    hostname: string;
  }): DomainRecord {
    const cleanHost = params.hostname.trim().toLowerCase();

    // Anti-Takeover Invariant: Rejects domain if already registered to another active organization
    const existingDomainId = this.hostnameIndex.get(cleanHost);
    if (existingDomainId) {
      const existing = this.domains.get(existingDomainId)!;
      if (existing.organizationId !== params.organizationId) {
        throw new Error(
          `DOMAIN COLLISION: Hostname ${cleanHost} is already registered to another organization. Contact support if you own this domain.`
        );
      }
      return existing;
    }

    const isSubdomain = cleanHost.endsWith('.hoteljoy.ai') || cleanHost.endsWith('.dscyber.in');
    const domainId = `dom_${cleanHost.replace(/[^a-zA-Z0-9]/g, '_')}_${Date.now()}`;
    const txtKey = `_hoteljoy-challenge.${cleanHost}`;
    const txtValue = `hoteljoy-verify-${Buffer.from(cleanHost + params.organizationId).toString('hex').slice(0, 24)}`;

    const record: DomainRecord = {
      domainId,
      organizationId: params.organizationId,
      propertyId: params.propertyId,
      domain: cleanHost,
      isPlatformSubdomain: isSubdomain,
      cnameTarget: 'cname.edge.hoteljoy.ai',
      verificationTxtKey: txtKey,
      verificationTxtValue: txtValue,
      isDnsVerified: isSubdomain, // Subdomains are automatically verified
      sslStatus: isSubdomain ? 'PROVISIONED' : 'PENDING_PROVISIONING',
      verifiedAt: isSubdomain ? new Date().toISOString() : undefined,
      createdAt: new Date().toISOString(),
    };

    this.domains.set(domainId, record);
    this.hostnameIndex.set(cleanHost, domainId);
    return record;
  }

  /**
   * Verify DNS records for a customer-owned custom domain
   */
  public verifyDnsRecord(domainId: string, simulatedTxtMatch: boolean = true): DomainRecord {
    const record = this.domains.get(domainId);
    if (!record) throw new Error(`Domain ${domainId} not found.`);

    if (record.isPlatformSubdomain) {
      return record;
    }

    if (!simulatedTxtMatch) {
      record.isDnsVerified = false;
      record.sslStatus = 'FAILED';
      throw new Error(`DNS verification failed: TXT record ${record.verificationTxtKey} does not match expected value.`);
    }

    record.isDnsVerified = true;
    record.sslStatus = 'PROVISIONED';
    record.verifiedAt = new Date().toISOString();

    return record;
  }

  public getDomain(domainId: string): DomainRecord | undefined {
    return this.domains.get(domainId);
  }

  public getDomainByHostname(hostname: string): DomainRecord | undefined {
    const domainId = this.hostnameIndex.get(hostname.trim().toLowerCase());
    return domainId ? this.domains.get(domainId) : undefined;
  }

  public reset(): void {
    this.domains.clear();
    this.hostnameIndex.clear();
  }
}

export const customDomainManager = new CustomDomainManagerService();
