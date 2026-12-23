/**
 * Phase 17: Account & Ownership Identity Graph
 * Models relationships between physical hotels, management companies, brands, asset owners, and legal buyers.
 * Implements deterministic deduplication and prevents unauthorized entity merges.
 */

export type AccountType =
  | 'HOTEL_PROPERTY'
  | 'HOTEL_BRAND'
  | 'HOTEL_CHAIN'
  | 'MANAGEMENT_COMPANY'
  | 'PROPERTY_OWNER'
  | 'LEGAL_CUSTOMER'
  | 'PROCUREMENT_ENTITY'
  | 'SAAS_CUSTOMER_ORGANIZATION';

export interface CommercialAccount {
  id: string;
  legalName: string;
  tradeName?: string;
  accountType: AccountType;
  corporateTaxId?: string;
  primaryDomain?: string;
  country: string;
  city: string;
  verificationStatus: 'UNVERIFIED' | 'SELF_REPORTED' | 'VERIFIED' | 'CONFLICTED';
  assignedOwnerId?: string;
  createdAt: string;
  updatedAt: string;
}

export interface AccountRelationship {
  id: string;
  sourceAccountId: string;
  targetAccountId: string;
  relationshipType: 'OWNS' | 'MANAGES' | 'FRANCHISES' | 'PROCURES_FOR' | 'LEGAL_REPRESENTATIVE_OF';
  validFrom: string;
  validTo?: string;
  verificationStatus: 'VERIFIED' | 'SELF_REPORTED' | 'DISPUTED';
}

export type DeduplicationResult =
  | { status: 'NEW_ACCOUNT'; matchedAccountId?: never }
  | { status: 'EXISTING_MATCH'; matchedAccountId: string; matchCriteria: 'PRIMARY_DOMAIN' | 'TAX_ID' }
  | { status: 'POSSIBLE_DUPLICATE'; potentialMatches: string[]; reason: string }
  | { status: 'CONFLICTED_IDENTITY'; conflictingAccounts: string[]; reason: string };

export class AccountIdentityGraph {
  private accounts = new Map<string, CommercialAccount>();
  private relationships = new Map<string, AccountRelationship>();

  public createAccount(params: {
    id: string;
    legalName: string;
    tradeName?: string;
    accountType: AccountType;
    corporateTaxId?: string;
    primaryDomain?: string;
    country: string;
    city: string;
    verificationStatus?: 'UNVERIFIED' | 'SELF_REPORTED' | 'VERIFIED' | 'CONFLICTED';
    assignedOwnerId?: string;
  }): CommercialAccount {
    const now = new Date().toISOString();
    const account: CommercialAccount = {
      id: params.id,
      legalName: params.legalName.trim(),
      tradeName: params.tradeName?.trim(),
      accountType: params.accountType,
      corporateTaxId: params.corporateTaxId?.trim(),
      primaryDomain: params.primaryDomain ? this.normalizeDomain(params.primaryDomain) : undefined,
      country: params.country.trim().toUpperCase(),
      city: params.city.trim(),
      verificationStatus: params.verificationStatus ?? 'UNVERIFIED',
      assignedOwnerId: params.assignedOwnerId,
      createdAt: now,
      updatedAt: now,
    };

    this.accounts.set(account.id, account);
    return account;
  }

  public getAccount(id: string): CommercialAccount | undefined {
    return this.accounts.get(id);
  }

  public addRelationship(params: {
    id: string;
    sourceAccountId: string;
    targetAccountId: string;
    relationshipType: 'OWNS' | 'MANAGES' | 'FRANCHISES' | 'PROCURES_FOR' | 'LEGAL_REPRESENTATIVE_OF';
    validFrom?: string;
    validTo?: string;
    verificationStatus?: 'VERIFIED' | 'SELF_REPORTED' | 'DISPUTED';
  }): AccountRelationship {
    if (!this.accounts.has(params.sourceAccountId)) {
      throw new Error(`Source account ${params.sourceAccountId} does not exist`);
    }
    if (!this.accounts.has(params.targetAccountId)) {
      throw new Error(`Target account ${params.targetAccountId} does not exist`);
    }

    const rel: AccountRelationship = {
      id: params.id,
      sourceAccountId: params.sourceAccountId,
      targetAccountId: params.targetAccountId,
      relationshipType: params.relationshipType,
      validFrom: params.validFrom ?? new Date().toISOString(),
      validTo: params.validTo,
      verificationStatus: params.verificationStatus ?? 'VERIFIED',
    };

    this.relationships.set(rel.id, rel);
    return rel;
  }

  public getRelationshipsForAccount(accountId: string): AccountRelationship[] {
    return Array.from(this.relationships.values()).filter(
      r => r.sourceAccountId === accountId || r.targetAccountId === accountId
    );
  }

  public evaluateDuplicate(candidate: {
    legalName: string;
    primaryDomain?: string;
    corporateTaxId?: string;
    country: string;
    city: string;
  }): DeduplicationResult {
    const normDomain = candidate.primaryDomain ? this.normalizeDomain(candidate.primaryDomain) : undefined;
    const all = Array.from(this.accounts.values());

    // 1. Exact match on Tax ID
    if (candidate.corporateTaxId) {
      const matchTax = all.find(a => a.corporateTaxId && a.corporateTaxId.toLowerCase() === candidate.corporateTaxId!.toLowerCase());
      if (matchTax) {
        return { status: 'EXISTING_MATCH', matchedAccountId: matchTax.id, matchCriteria: 'TAX_ID' };
      }
    }

    // 2. Exact match on primary domain
    if (normDomain) {
      const matchDomain = all.find(a => a.primaryDomain && a.primaryDomain === normDomain);
      if (matchDomain) {
        return { status: 'EXISTING_MATCH', matchedAccountId: matchDomain.id, matchCriteria: 'PRIMARY_DOMAIN' };
      }
    }

    // 3. Fuzzy name match or address overlap (suggest duplicate, but never auto-merge)
    const normalizedCandidateName = candidate.legalName.toLowerCase().replace(/[^a-z0-9]/g, '');
    const potentialMatches = all.filter(a => {
      const normExisting = a.legalName.toLowerCase().replace(/[^a-z0-9]/g, '');
      const nameSimilar = normExisting.includes(normalizedCandidateName) || normalizedCandidateName.includes(normExisting);
      const sameLocation = a.country === candidate.country.toUpperCase() && a.city.toLowerCase() === candidate.city.toLowerCase();
      return nameSimilar && sameLocation;
    }).map(a => a.id);

    if (potentialMatches.length > 0) {
      return {
        status: 'POSSIBLE_DUPLICATE',
        potentialMatches,
        reason: 'Similar legal trade name in identical city/country requires manual human review before merging.',
      };
    }

    return { status: 'NEW_ACCOUNT' };
  }

  private normalizeDomain(domain: string): string {
    return domain.toLowerCase().replace(/^https?:\/\//, '').replace(/^www\./, '').split('/')[0].trim();
  }

  public clear(): void {
    this.accounts.clear();
    this.relationships.clear();
  }
}

export const accountIdentityGraph = new AccountIdentityGraph();
