/**
 * Phase 12 V2: Unified Guest Identity Trust Graph & Delegated Access
 * Anti-Enumeration Claiming, Scoped Family/Group Grants & Zero-Trust Access
 */

import { createHmac, timingSafeEqual, randomBytes } from 'crypto';

export type IdentityNodeType =
  | 'GUEST_PORTAL_ACCOUNT'
  | 'CRM_GUEST_PROFILE'
  | 'PRIMARY_BOOKER'
  | 'ACCOMPANYING_GUEST'
  | 'CORPORATE_TRAVELER'
  | 'GROUP_ORGANIZER'
  | 'AUTHORIZED_PAYER';

export type TrustLevel = 'UNVERIFIED' | 'CHALLENGE_PENDING' | 'VERIFIED' | 'SUSPENDED';

export type AccessScope =
  | 'VIEW_RESERVATION'
  | 'REQUEST_KEY'
  | 'ORDER_SERVICES'
  | 'VIEW_FOLIO'
  | 'SETTLE_FOLIO'
  | 'INVITE_COMPANION';

export interface IdentityTrustNode {
  id: string;
  tenantId: string;
  nodeType: IdentityNodeType;
  trustLevel: TrustLevel;
  identifier: string; // email, phone, or corporate id
  displayName: string;
  passkeyCredentialId?: string;
  crmProfileId?: string;
  metadata: Record<string, any>;
  createdAt: string;
  updatedAt: string;
}

export interface DelegatedAccessGrant {
  id: string;
  tenantId: string;
  propertyId: string;
  reservationId: string;
  granterNodeId: string;
  granteeNodeId: string;
  granteeRole: IdentityNodeType;
  scopes: AccessScope[];
  maxSpendAllowanceCents: number;
  status: 'ACTIVE' | 'REVOKED' | 'EXPIRED';
  revokedAt?: string;
  revocationReason?: string;
  createdAt: string;
  updatedAt: string;
}

export interface OneTimeInvitationToken {
  token: string;
  tenantId: string;
  propertyId: string;
  reservationId: string;
  expiresAt: string;
  used: boolean;
}

export interface StoredReservationRecord {
  reservationId: string;
  tenantId: string;
  propertyId: string;
  confirmationCode: string;
  primaryLastName: string;
  primaryEmail: string;
  primaryPhone?: string;
  maxOccupancy: number;
  roomNumber?: string;
}

export class IdentityTrustGraphService {
  private nodes: Map<string, IdentityTrustNode> = new Map();
  private grants: Map<string, DelegatedAccessGrant> = new Map();
  private reservations: Map<string, StoredReservationRecord> = new Map();
  private invitationTokens: Map<string, OneTimeInvitationToken> = new Map();
  private failedAttempts: Map<string, { count: number; lockedUntilMs?: number }> = new Map();
  private keyRevocationCallbacks: Array<(reservationId: string, guestNodeId: string) => void> = [];

  private secretKey: string = 'hoteljoy_phase12_v2_hmac_secret_token_salt';

  public reset(): void {
    this.nodes.clear();
    this.grants.clear();
    this.reservations.clear();
    this.invitationTokens.clear();
    this.failedAttempts.clear();
    this.keyRevocationCallbacks = [];
  }

  public registerKeyRevocationListener(cb: (reservationId: string, guestNodeId: string) => void): void {
    this.keyRevocationCallbacks.push(cb);
  }

  /**
   * Register a PMS reservation for claiming verification.
   */
  public registerReservation(res: StoredReservationRecord): void {
    this.reservations.set(`${res.tenantId}:${res.reservationId}`, res);
    this.reservations.set(`${res.tenantId}:code:${res.confirmationCode.toUpperCase()}`, res);
  }

  public getReservation(tenantId: string, reservationId: string): StoredReservationRecord | undefined {
    return this.reservations.get(`${tenantId}:${reservationId}`);
  }

  /**
   * Create or update an Identity Trust Node.
   */
  public createOrUpdateNode(params: {
    id?: string;
    tenantId: string;
    nodeType: IdentityNodeType;
    trustLevel?: TrustLevel;
    identifier: string;
    displayName: string;
    passkeyCredentialId?: string;
    crmProfileId?: string;
    metadata?: Record<string, any>;
  }): IdentityTrustNode {
    const id = params.id || `node_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
    const now = new Date().toISOString();
    const existing = this.nodes.get(id);

    const node: IdentityTrustNode = {
      id,
      tenantId: params.tenantId,
      nodeType: params.nodeType,
      trustLevel: params.trustLevel || existing?.trustLevel || 'UNVERIFIED',
      identifier: params.identifier.trim().toLowerCase(),
      displayName: params.displayName,
      passkeyCredentialId: params.passkeyCredentialId || existing?.passkeyCredentialId,
      crmProfileId: params.crmProfileId || existing?.crmProfileId,
      metadata: { ...(existing?.metadata || {}), ...(params.metadata || {}) },
      createdAt: existing?.createdAt || now,
      updatedAt: now,
    };

    this.nodes.set(id, node);
    return node;
  }

  public getNode(nodeId: string): IdentityTrustNode | undefined {
    return this.nodes.get(nodeId);
  }

  public suspendNode(nodeId: string, reason: string): IdentityTrustNode {
    const node = this.nodes.get(nodeId);
    if (!node) {
      throw new Error(`Node not found: ${nodeId}`);
    }
    node.trustLevel = 'SUSPENDED';
    node.metadata.suspendReason = reason;
    node.updatedAt = new Date().toISOString();
    this.nodes.set(nodeId, node);
    return node;
  }

  /**
   * Anti-enumeration rate-limited reservation claim.
   */
  public claimReservation(params: {
    tenantId: string;
    clientFingerprint: string;
    confirmationCode: string;
    lastName: string;
    guestNodeId: string;
  }): { success: boolean; grant?: DelegatedAccessGrant; error?: string } {
    const rateKey = `${params.tenantId}:${params.clientFingerprint}`;
    const now = Date.now();
    const attempt = this.failedAttempts.get(rateKey) || { count: 0 };

    if (attempt.lockedUntilMs && attempt.lockedUntilMs > now) {
      const waitMins = Math.ceil((attempt.lockedUntilMs - now) / 60000);
      throw new Error(`Too many failed attempts. Rate limit enforced. Please wait ${waitMins} minute(s).`);
    }

    const node = this.nodes.get(params.guestNodeId);
    if (!node || node.trustLevel === 'SUSPENDED') {
      throw new Error('Unauthorized: Identity node is invalid or suspended');
    }

    const res = this.reservations.get(`${params.tenantId}:code:${params.confirmationCode.toUpperCase()}`);

    // Constant-time check simulation and validation
    const isValidRes = !!res;
    const matchesLastName = isValidRes && res.primaryLastName.toLowerCase() === params.lastName.trim().toLowerCase();

    if (!isValidRes || !matchesLastName) {
      attempt.count += 1;
      if (attempt.count >= 5) {
        attempt.lockedUntilMs = now + 15 * 60 * 1000; // 15-minute lock
      }
      this.failedAttempts.set(rateKey, attempt);
      return {
        success: false,
        error: 'Unable to locate reservation with provided credentials. Please contact the front desk.',
      };
    }

    // Reset failed counter upon successful match
    this.failedAttempts.delete(rateKey);

    // Promote node to VERIFIED
    node.trustLevel = 'VERIFIED';
    node.nodeType = 'PRIMARY_BOOKER';
    node.updatedAt = new Date().toISOString();

    // Create or return existing Primary Booker grant
    const grantId = `grant_${params.tenantId}_${res.reservationId}_${node.id}`;
    let grant = this.grants.get(grantId);
    if (!grant || grant.status !== 'ACTIVE') {
      grant = {
        id: grantId,
        tenantId: params.tenantId,
        propertyId: res.propertyId,
        reservationId: res.reservationId,
        granterNodeId: node.id,
        granteeNodeId: node.id,
        granteeRole: 'PRIMARY_BOOKER',
        scopes: [
          'VIEW_RESERVATION',
          'REQUEST_KEY',
          'ORDER_SERVICES',
          'VIEW_FOLIO',
          'SETTLE_FOLIO',
          'INVITE_COMPANION',
        ],
        maxSpendAllowanceCents: 1000000, // primary holds main allowance
        status: 'ACTIVE',
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      };
      this.grants.set(grantId, grant);
    }

    return { success: true, grant };
  }

  /**
   * Cryptographic one-time invitation link generator.
   */
  public generateInvitationToken(params: {
    tenantId: string;
    propertyId: string;
    reservationId: string;
    expiresInHours?: number;
  }): string {
    const expiresAt = new Date(Date.now() + (params.expiresInHours || 72) * 3600 * 1000).toISOString();
    const nonce = randomBytes(8).toString('hex');
    const payload = `${params.tenantId}:${params.reservationId}:${expiresAt}:${nonce}`;
    const hmac = createHmac('sha256', this.secretKey).update(payload).digest('hex');
    const token = `inv_${Buffer.from(payload).toString('base64url')}.${hmac}`;

    this.invitationTokens.set(token, {
      token,
      tenantId: params.tenantId,
      propertyId: params.propertyId,
      reservationId: params.reservationId,
      expiresAt,
      used: false,
    });

    return token;
  }

  /**
   * Redeem cryptographic one-time invitation token.
   */
  public redeemInvitationToken(params: {
    token: string;
    guestNodeId: string;
  }): { success: boolean; grant?: DelegatedAccessGrant; error?: string } {
    const record = this.invitationTokens.get(params.token);
    if (!record) {
      return { success: false, error: 'Invalid or unknown invitation token' };
    }

    if (record.used) {
      return { success: false, error: 'Invitation token has already been redeemed' };
    }

    if (new Date(record.expiresAt).getTime() < Date.now()) {
      return { success: false, error: 'Invitation token has expired' };
    }

    // Verify HMAC signature
    const parts = params.token.split('.');
    if (parts.length !== 2) {
      return { success: false, error: 'Malformed invitation token' };
    }

    const payload = Buffer.from(parts[0].replace('inv_', ''), 'base64url').toString('utf-8');
    const expectedHmac = createHmac('sha256', this.secretKey).update(payload).digest('hex');

    if (!timingSafeEqual(Buffer.from(parts[1]), Buffer.from(expectedHmac))) {
      return { success: false, error: 'Cryptographic signature verification failed' };
    }

    const node = this.nodes.get(params.guestNodeId);
    if (!node || node.trustLevel === 'SUSPENDED') {
      return { success: false, error: 'Unauthorized: Guest node is invalid or suspended' };
    }

    record.used = true;
    node.trustLevel = 'VERIFIED';

    const grantId = `grant_${record.tenantId}_${record.reservationId}_${node.id}`;
    const grant: DelegatedAccessGrant = {
      id: grantId,
      tenantId: record.tenantId,
      propertyId: record.propertyId,
      reservationId: record.reservationId,
      granterNodeId: node.id,
      granteeNodeId: node.id,
      granteeRole: 'PRIMARY_BOOKER',
      scopes: [
        'VIEW_RESERVATION',
        'REQUEST_KEY',
        'ORDER_SERVICES',
        'VIEW_FOLIO',
        'SETTLE_FOLIO',
        'INVITE_COMPANION',
      ],
      maxSpendAllowanceCents: 1000000,
      status: 'ACTIVE',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    this.grants.set(grantId, grant);

    return { success: true, grant };
  }

  /**
   * Delegate access to a family member, companion, or corporate traveler.
   */
  public delegateCompanionAccess(params: {
    tenantId: string;
    propertyId: string;
    reservationId: string;
    granterNodeId: string;
    companionNodeId: string;
    role?: IdentityNodeType;
    scopes: AccessScope[];
    maxSpendAllowanceCents?: number;
  }): DelegatedAccessGrant {
    // Check granter authority
    const granter = this.nodes.get(params.granterNodeId);
    if (!granter || granter.trustLevel !== 'VERIFIED') {
      throw new Error('Unauthorized: Granter must be a verified identity');
    }

    const res = this.reservations.get(`${params.tenantId}:${params.reservationId}`);
    if (res) {
      // Check room occupancy capacity invariant
      const activeGrants = Array.from(this.grants.values()).filter(
        (g) => g.reservationId === params.reservationId && g.status === 'ACTIVE'
      );
      if (activeGrants.length >= res.maxOccupancy) {
        throw new Error(
          `Cannot delegate companion access: Room max occupancy limit (${res.maxOccupancy}) reached`
        );
      }
    }

    const companion = this.nodes.get(params.companionNodeId);
    if (!companion) {
      throw new Error(`Companion identity node not found: ${params.companionNodeId}`);
    }

    // Role assignment
    const role = params.role || 'ACCOMPANYING_GUEST';
    companion.nodeType = role;
    companion.trustLevel = 'VERIFIED';

    const grantId = `grant_comp_${params.reservationId}_${companion.id}`;
    const grant: DelegatedAccessGrant = {
      id: grantId,
      tenantId: params.tenantId,
      propertyId: params.propertyId,
      reservationId: params.reservationId,
      granterNodeId: params.granterNodeId,
      granteeNodeId: params.companionNodeId,
      granteeRole: role,
      scopes: params.scopes,
      maxSpendAllowanceCents: params.maxSpendAllowanceCents ?? 10000, // e.g. $100 default companion spend cap
      status: 'ACTIVE',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    this.grants.set(grantId, grant);
    return grant;
  }

  /**
   * Revoke companion access grant independently without affecting primary stay.
   */
  public revokeGrant(params: {
    grantId: string;
    revokedByNodeId: string;
    reason?: string;
  }): DelegatedAccessGrant {
    const grant = this.grants.get(params.grantId);
    if (!grant) {
      throw new Error(`Grant not found: ${params.grantId}`);
    }

    if (grant.granteeRole === 'PRIMARY_BOOKER' && grant.granteeNodeId !== params.revokedByNodeId) {
      throw new Error('Cannot revoke primary booker grant via companion revocation');
    }

    grant.status = 'REVOKED';
    grant.revokedAt = new Date().toISOString();
    grant.revocationReason = params.reason || 'Revoked by primary booker or front desk';
    grant.updatedAt = new Date().toISOString();

    // Trigger immediate digital key revocation for this companion
    this.keyRevocationCallbacks.forEach((cb) => cb(grant.reservationId, grant.granteeNodeId));

    return grant;
  }

  public listGrantsForReservation(reservationId: string): DelegatedAccessGrant[] {
    return Array.from(this.grants.values()).filter((g) => g.reservationId === reservationId);
  }

  public getGrant(grantId: string): DelegatedAccessGrant | undefined {
    return this.grants.get(grantId);
  }

  /**
   * Verify scoped permission for an action.
   */
  public checkScope(params: {
    reservationId: string;
    guestNodeId: string;
    requiredScope: AccessScope;
  }): boolean {
    const grant = Array.from(this.grants.values()).find(
      (g) =>
        g.reservationId === params.reservationId &&
        g.granteeNodeId === params.guestNodeId &&
        g.status === 'ACTIVE'
    );
    if (!grant) return false;
    return grant.scopes.includes(params.requiredScope);
  }
}

export const identityTrustGraph = new IdentityTrustGraphService();
