/**
 * Phase 18: OAuth & Scoped Permissions Engine
 * Enforces RFC 9700 (PKCE, state validation) and RFC 10017 browser security.
 * Applies multi-tenant BOLA and BOPLA resource-level access defenses.
 */

import crypto from 'node:crypto';

export interface OAuthGrantRecord {
  grantId: string;
  installationId: string;
  tenantId: string;
  propertyScope: string[];
  approvedScopes: string[];
  accessTokenHash: string;
  refreshTokenHash?: string;
  expiresAt: string;
  revokedAt?: string;
  createdAt: string;
}

export class OAuthPermissionsEngine {
  private grants = new Map<string, OAuthGrantRecord>(); // tokenHash -> grant
  private authCodes = new Map<string, {
    codeChallenge: string;
    state: string;
    installationId: string;
    tenantId: string;
    propertyScope: string[];
    approvedScopes: string[];
    expiresAt: number;
  }>();

  public registerClient(params: { appId: string; redirectUris: string[]; supportedGrantTypes?: string[] }) {
    return {
      clientId: `client_${params.appId}`,
      redirectUris: params.redirectUris,
      supportedGrantTypes: params.supportedGrantTypes ?? ['authorization_code', 'refresh_token'],
    };
  }

  public createAuthorizationCode(params: {
    code: string;
    codeChallenge: string;
    state: string;
    installationId: string;
    tenantId: string;
    propertyScope: string[];
    approvedScopes: string[];
  }): void {
    this.authCodes.set(params.code, {
      codeChallenge: params.codeChallenge,
      state: params.state,
      installationId: params.installationId,
      tenantId: params.tenantId,
      propertyScope: params.propertyScope,
      approvedScopes: params.approvedScopes,
      expiresAt: Date.now() + 600 * 1000, // 10 minutes
    });
  }

  public createAuthCode(params: {
    code: string;
    codeChallenge: string;
    state: string;
    installationId: string;
    tenantId: string;
    propertyScope: string[];
    approvedScopes: string[];
  }): void {
    return this.createAuthorizationCode(params);
  }

  public exchangeCodeForToken(params: {
    code: string;
    codeVerifier: string;
    expectedState: string;
  }): { accessToken: string; grant: OAuthGrantRecord } {
    const record = this.authCodes.get(params.code);
    if (!record) {
      throw new Error('Invalid or expired authorization code');
    }
    this.authCodes.delete(params.code); // Single-use code

    if (Date.now() > record.expiresAt) {
      throw new Error('Authorization code has expired');
    }

    // State verification (RFC 9700)
    if (record.state !== params.expectedState) {
      throw new Error('OAuth State Mismatch: Possible CSRF attack detected');
    }

    // PKCE verification (RFC 7636 / RFC 9700)
    const computedChallenge = crypto
      .createHash('sha256')
      .update(params.codeVerifier)
      .digest('base64url');

    if (computedChallenge !== record.codeChallenge) {
      throw new Error('PKCE Verification Failed: Code verifier does not match challenge');
    }

    const rawToken = `mkt_tok_${crypto.randomBytes(24).toString('hex')}`;
    const tokenHash = crypto.createHash('sha256').update(rawToken).digest('hex');

    const now = new Date();
    const expiresAt = new Date(now.getTime() + 3600 * 1000).toISOString(); // 1 hour

    const grant: OAuthGrantRecord = {
      grantId: `grt_${crypto.randomBytes(8).toString('hex')}`,
      installationId: record.installationId,
      tenantId: record.tenantId,
      propertyScope: record.propertyScope,
      approvedScopes: record.approvedScopes,
      accessTokenHash: tokenHash,
      expiresAt,
      createdAt: now.toISOString(),
    };

    this.grants.set(tokenHash, grant);
    return { accessToken: rawToken, grant };
  }

  public validateTokenAccess(params: {
    accessToken: string;
    targetTenantId: string;
    targetPropertyId: string;
    requiredScope: string;
  }): { allowed: boolean; reason?: string } {
    const tokenHash = crypto.createHash('sha256').update(params.accessToken).digest('hex');
    const grant = this.grants.get(tokenHash);

    if (!grant) {
      return { allowed: false, reason: 'Invalid or unknown OAuth access token' };
    }

    if (grant.revokedAt) {
      return { allowed: false, reason: 'OAuth grant has been revoked by hotel administrator' };
    }

    if (new Date() > new Date(grant.expiresAt)) {
      return { allowed: false, reason: 'OAuth access token has expired' };
    }

    // 1. Tenant Scope BOLA Defense
    if (grant.tenantId !== params.targetTenantId) {
      return {
        allowed: false,
        reason: `Tenant Isolation Violation: Token issued for tenant ${grant.tenantId} cannot access tenant ${params.targetTenantId}`,
      };
    }

    // 2. Property Scope BOLA Defense
    if (!grant.propertyScope.includes(params.targetPropertyId)) {
      return {
        allowed: false,
        reason: `Property Scope Violation: Token not authorized for property ${params.targetPropertyId}`,
      };
    }

    // 3. Action / Resource Scope Check
    if (!grant.approvedScopes.includes(params.requiredScope)) {
      return {
        allowed: false,
        reason: `Insufficient Scope: Token lacks required scope ${params.requiredScope}`,
      };
    }

    // 4. Prohibited Generic Action Guard
    if (params.requiredScope.includes('admin.root') || params.requiredScope.includes('finance.payout')) {
      return {
        allowed: false,
        reason: 'Privileged Action Denied: Marketplace apps cannot execute un-scoped administrative or payout commands.',
      };
    }

    return { allowed: true };
  }

  public revokeGrant(rawToken: string): void {
    const tokenHash = crypto.createHash('sha256').update(rawToken).digest('hex');
    const grant = this.grants.get(tokenHash);
    if (grant) {
      grant.revokedAt = new Date().toISOString();
    }
  }

  public revokeGrantsForInstallation(installationId: string): void {
    const now = new Date().toISOString();
    for (const grant of this.grants.values()) {
      if (grant.installationId === installationId) {
        grant.revokedAt = now;
      }
    }
  }

  public clear(): void {
    this.grants.clear();
    this.authCodes.clear();
  }
}

export const oauthPermissionsEngine = new OAuthPermissionsEngine();
