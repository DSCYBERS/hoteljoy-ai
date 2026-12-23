/**
 * Phase 12: Guest Identity, Reservation Claiming & Access Security
 * Cryptographic Invitation Tokens, Brute-Force Rate Limiting & Scoped Permissions
 */

import { createHash, randomBytes } from 'crypto';

export interface GuestPortalIdentity {
  id: string;
  email: string;
  phone?: string;
  fullName: string;
  passkeyCredentialId?: string;
  status: 'ACTIVE' | 'SUSPENDED' | 'REVOKED';
  createdAt: string;
  updatedAt: string;
}

export interface ReservationInvitation {
  id: string;
  tenantId: string;
  propertyId: string;
  reservationId: string;
  tokenHash: string;
  expiresAt: string;
  status: 'PENDING' | 'REDEEMED' | 'EXPIRED' | 'REVOKED';
  redeemedByGuestId?: string;
  redeemedAt?: string;
  createdAt: string;
}

export interface GuestStayAccessGrant {
  id: string;
  tenantId: string;
  propertyId: string;
  reservationId: string;
  guestId: string;
  role: 'PRIMARY_BOOKER' | 'ACCOMPANYING_GUEST';
  permissions: Array<
    | 'VIEW_STAY'
    | 'SUBMIT_PREARRIVAL'
    | 'DIGITAL_KEY'
    | 'REQUEST_SERVICE'
    | 'ORDER_ROOM_SERVICE'
    | 'VIEW_FOLIO'
    | 'MAKE_PAYMENT'
    | 'EXPRESS_CHECKOUT'
  >;
  status: 'ACTIVE' | 'REVOKED' | 'EXPIRED';
  createdAt: string;
}

export class GuestIdentityAuthService {
  private identities: Map<string, GuestPortalIdentity> = new Map();
  private invitations: Map<string, ReservationInvitation> = new Map();
  private grants: Map<string, GuestStayAccessGrant> = new Map();
  private failedAttempts: Map<string, { count: number; lockedUntilMs?: number }> = new Map();

  public reset(): void {
    this.identities.clear();
    this.invitations.clear();
    this.grants.clear();
    this.failedAttempts.clear();
  }

  /**
   * Registers or retrieves a guest portal identity.
   */
  public registerGuest(params: {
    email: string;
    fullName: string;
    phone?: string;
    passkeyCredentialId?: string;
  }): GuestPortalIdentity {
    const existing = Array.from(this.identities.values()).find(
      i => i.email.toLowerCase() === params.email.toLowerCase()
    );
    if (existing) {
      if (params.passkeyCredentialId) {
        existing.passkeyCredentialId = params.passkeyCredentialId;
      }
      existing.updatedAt = new Date().toISOString();
      return existing;
    }

    const id = `guest_usr_${Date.now()}_${randomBytes(4).toString('hex')}`;
    const identity: GuestPortalIdentity = {
      id,
      email: params.email.toLowerCase(),
      phone: params.phone,
      fullName: params.fullName,
      passkeyCredentialId: params.passkeyCredentialId,
      status: 'ACTIVE',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    };

    this.identities.set(id, identity);
    return identity;
  }

  public getIdentity(guestId: string): GuestPortalIdentity | undefined {
    return this.identities.get(guestId);
  }

  /**
   * Generates a secure, high-entropy one-time invitation token for a reservation.
   * Returns plaintext token to be emailed/SMSed to guest; stores only SHA-256 hash.
   */
  public createInvitation(params: {
    tenantId: string;
    propertyId: string;
    reservationId: string;
    expiresInHours?: number;
  }): { invitationId: string; plaintextToken: string; expiresAt: string } {
    const plaintextToken = `inv_${randomBytes(24).toString('hex')}`;
    const tokenHash = createHash('sha256').update(plaintextToken).digest('hex');
    const hours = params.expiresInHours ?? 72; // Default 72h
    const expiresAt = new Date(Date.now() + hours * 3600 * 1000).toISOString();

    const invitationId = `inv_rec_${Date.now()}_${randomBytes(4).toString('hex')}`;
    const invitation: ReservationInvitation = {
      id: invitationId,
      tenantId: params.tenantId,
      propertyId: params.propertyId,
      reservationId: params.reservationId,
      tokenHash,
      expiresAt,
      status: 'PENDING',
      createdAt: new Date().toISOString()
    };

    this.invitations.set(tokenHash, invitation);
    return { invitationId, plaintextToken, expiresAt };
  }

  /**
   * Claims a reservation using an invitation token.
   * Enforces brute-force rate limits, token expiry, and replay protection.
   */
  public claimReservation(params: {
    guestId: string;
    plaintextToken: string;
    clientIp: string;
    role?: GuestStayAccessGrant['role'];
  }): GuestStayAccessGrant {
    // 1. Brute-force rate limiting check
    const rateLimitKey = params.clientIp;
    const attemptRecord = this.failedAttempts.get(rateLimitKey);
    if (attemptRecord?.lockedUntilMs && Date.now() < attemptRecord.lockedUntilMs) {
      const waitMins = Math.ceil((attemptRecord.lockedUntilMs - Date.now()) / 60000);
      throw new Error(`SECURITY_ALERT_RATE_LIMITED: Too many failed reservation claim attempts. Locked out for ${waitMins} minute(s).`);
    }

    const tokenHash = createHash('sha256').update(params.plaintextToken).digest('hex');
    const invitation = this.invitations.get(tokenHash);

    if (!invitation) {
      this.recordFailedAttempt(rateLimitKey);
      throw new Error('SECURITY_ALERT_INVALID_TOKEN: Invitation token not found or invalid.');
    }

    // 2. Expiry Check
    if (new Date() > new Date(invitation.expiresAt)) {
      invitation.status = 'EXPIRED';
      throw new Error('SECURITY_ALERT_TOKEN_EXPIRED: The reservation invitation token has expired.');
    }

    // 3. Replay Check
    if (invitation.status === 'REDEEMED') {
      throw new Error('SECURITY_ALERT_TOKEN_REPLAY: This invitation token has already been redeemed.');
    }

    if (invitation.status !== 'PENDING') {
      throw new Error(`SECURITY_ALERT_TOKEN_INVALID: Invitation token is ${invitation.status}.`);
    }

    const guest = this.identities.get(params.guestId);
    if (!guest || guest.status !== 'ACTIVE') {
      throw new Error('Unauthorized: Guest account is invalid or suspended.');
    }

    // Mark invitation redeemed
    invitation.status = 'REDEEMED';
    invitation.redeemedByGuestId = params.guestId;
    invitation.redeemedAt = new Date().toISOString();

    // Reset failed attempts on success
    this.failedAttempts.delete(rateLimitKey);

    // 4. Create Scoped Access Grant
    const role = params.role || 'PRIMARY_BOOKER';
    const permissions: GuestStayAccessGrant['permissions'] =
      role === 'PRIMARY_BOOKER'
        ? [
            'VIEW_STAY',
            'SUBMIT_PREARRIVAL',
            'DIGITAL_KEY',
            'REQUEST_SERVICE',
            'ORDER_ROOM_SERVICE',
            'VIEW_FOLIO',
            'MAKE_PAYMENT',
            'EXPRESS_CHECKOUT'
          ]
        : [
            'VIEW_STAY',
            'DIGITAL_KEY',
            'REQUEST_SERVICE',
            'ORDER_ROOM_SERVICE'
            // Accompanying guests CANNOT view primary booker's folio, make payments, or execute checkout
          ];

    const grantId = `grant_${params.guestId}_${invitation.reservationId}`;
    const grant: GuestStayAccessGrant = {
      id: grantId,
      tenantId: invitation.tenantId,
      propertyId: invitation.propertyId,
      reservationId: invitation.reservationId,
      guestId: params.guestId,
      role,
      permissions,
      status: 'ACTIVE',
      createdAt: new Date().toISOString()
    };

    this.grants.set(grantId, grant);
    return grant;
  }

  public getGrant(grantId: string): GuestStayAccessGrant | undefined {
    return this.grants.get(grantId);
  }

  public getGrantsForGuest(guestId: string): GuestStayAccessGrant[] {
    return Array.from(this.grants.values()).filter(g => g.guestId === guestId && g.status === 'ACTIVE');
  }

  public revokeGrant(grantId: string): void {
    const grant = this.grants.get(grantId);
    if (grant) {
      grant.status = 'REVOKED';
    }
  }

  /**
   * Enforces that an operation by guestId on reservationId is strictly authorized
   * and belongs to the specified tenant/property.
   */
  public assertStayAccess(
    guestId: string,
    reservationId: string,
    requiredPermission: GuestStayAccessGrant['permissions'][number],
    tenantId: string,
    propertyId: string
  ): GuestStayAccessGrant {
    const grant = Array.from(this.grants.values()).find(
      g => g.guestId === guestId && g.reservationId === reservationId && g.status === 'ACTIVE'
    );

    if (!grant) {
      throw new Error(`SECURITY_ALERT_UNAUTHORIZED_STAY_ACCESS: Guest has no active authorization grant for reservation ${reservationId}.`);
    }

    if (grant.tenantId !== tenantId || grant.propertyId !== propertyId) {
      throw new Error(`SECURITY_ALERT_TENANT_VIOLATION: Cross-property access attempt blocked.`);
    }

    if (!grant.permissions.includes(requiredPermission)) {
      throw new Error(`SECURITY_ALERT_PERMISSION_DENIED: Role '${grant.role}' lacks permission '${requiredPermission}'.`);
    }

    return grant;
  }

  private recordFailedAttempt(key: string): void {
    const current = this.failedAttempts.get(key) || { count: 0 };
    current.count++;
    if (current.count >= 5) {
      // Lock out for 30 minutes
      current.lockedUntilMs = Date.now() + 30 * 60 * 1000;
    }
    this.failedAttempts.set(key, current);
  }
}

export const guestIdentityAuthService = new GuestIdentityAuthService();
