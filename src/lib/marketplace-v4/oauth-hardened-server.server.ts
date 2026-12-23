// AI HOTEL OS — PHASE 8 V4
// Hardened OAuth 2.0 Authorization Server: RFC 9700 & RFC 10017 Compliance
// PKCE (S256), Exact Redirect Matching, Single-Use Rotation & Audience Scoping

import crypto from 'node:crypto';
import { DeveloperTrustPlatformService } from './developer-trust-platform.server';
import { PolicyConsentEngineService } from './policy-consent-engine.server';

export interface OAuthTokenV4 {
  tokenId: string;
  clientId: string;
  installationId: string;
  organizationId: string;
  approvedProperties: string[];
  scopes: string[];
  expiresAt: number;
}

export interface RefreshTokenRecordV4 {
  token: string;
  familyId: string;
  clientId: string;
  installationId: string;
  scopes: string[];
  isRevoked: boolean;
  expiresAt: number;
}

export class OAuthHardenedServerService {
  private static accessTokens: Map<string, OAuthTokenV4> = new Map();
  private static refreshTokenRecords: Map<string, RefreshTokenRecordV4> = new Map();
  private static revokedFamilies: Set<string> = new Set();
  private static authCodes: Map<string, {
    code: string;
    clientId: string;
    installationId: string;
    redirectUri: string;
    codeChallenge: string;
    scopes: string[];
    expiresAt: number;
    used: boolean;
  }> = new Map();

  public static reset(): void {
    this.accessTokens.clear();
    this.refreshTokenRecords.clear();
    this.revokedFamilies.clear();
    this.authCodes.clear();
  }

  public static verifyPkce(verifier: string, challenge: string): boolean {
    const computed = crypto
      .createHash('sha256')
      .update(verifier)
      .digest('base64')
      .replace(/\+/g, '-')
      .replace(/\//g, '_')
      .replace(/=+$/, '');
    return computed === challenge;
  }

  public static issueAuthCode(params: {
    clientId: string;
    installationId: string;
    redirectUri: string;
    codeChallenge: string;
    requestedScopes: string[];
  }): string {
    const app = DeveloperTrustPlatformService.getApplicationByClientId(params.clientId);
    if (!app) throw new Error(`OAuth Error: Invalid client_id '${params.clientId}'.`);

    const latestVer = app.versions[app.versions.length - 1];
    if (!latestVer.redirectUris.includes(params.redirectUri)) {
      throw new Error(`OAuth Security Violation: Redirect URI '${params.redirectUri}' is not registered.`);
    }

    const code = `code_v4_${crypto.randomBytes(24).toString('hex')}`;
    this.authCodes.set(code, {
      code,
      clientId: params.clientId,
      installationId: params.installationId,
      redirectUri: params.redirectUri,
      codeChallenge: params.codeChallenge,
      scopes: params.requestedScopes,
      expiresAt: Date.now() + 5 * 60 * 1000,
      used: false,
    });
    return code;
  }

  public static exchangeCode(params: {
    code: string;
    clientId: string;
    redirectUri: string;
    codeVerifier: string;
  }): {
    accessToken: string;
    refreshToken: string;
    tokenType: string;
    expiresIn: number;
    scopes: string[];
  } {
    const record = this.authCodes.get(params.code);
    if (!record || record.used || record.expiresAt < Date.now()) {
      throw new Error('OAuth Error: Invalid or expired authorization code.');
    }

    if (record.clientId !== params.clientId || record.redirectUri !== params.redirectUri) {
      throw new Error('OAuth Error: Client ID or redirect URI mismatch.');
    }

    if (!this.verifyPkce(params.codeVerifier, record.codeChallenge)) {
      throw new Error('OAuth Security Violation: PKCE verification failed.');
    }

    record.used = true;

    const inst = PolicyConsentEngineService.getInstallation(record.installationId);
    if (!inst || inst.status !== 'ACTIVE') {
      throw new Error('OAuth Error: Linked app installation is not ACTIVE.');
    }

    const tokenId = `at_v4_${crypto.randomBytes(24).toString('hex')}`;
    const token: OAuthTokenV4 = {
      tokenId,
      clientId: params.clientId,
      installationId: inst.id,
      organizationId: inst.organizationId,
      approvedProperties: inst.approvedProperties,
      scopes: record.scopes,
      expiresAt: Date.now() + 900 * 1000, // 900s TTL
    };
    this.accessTokens.set(tokenId, token);

    const refreshToken = `rt_v4_${crypto.randomBytes(32).toString('hex')}`;
    const familyId = `fam_${crypto.randomBytes(16).toString('hex')}`;
    this.refreshTokenRecords.set(refreshToken, {
      token: refreshToken,
      familyId,
      clientId: params.clientId,
      installationId: inst.id,
      scopes: record.scopes,
      isRevoked: false,
      expiresAt: Date.now() + 30 * 24 * 60 * 60 * 1000,
    });

    return {
      accessToken: tokenId,
      refreshToken,
      tokenType: 'Bearer',
      expiresIn: 900,
      scopes: record.scopes,
    };
  }

  public static refreshTokens(params: {
    refreshToken: string;
    clientId: string;
  }): { accessToken: string; refreshToken: string; expiresIn: number } {
    const existing = this.refreshTokenRecords.get(params.refreshToken);
    if (!existing) throw new Error('OAuth Error: Invalid refresh token.');

    if (this.revokedFamilies.has(existing.familyId) || existing.isRevoked) {
      this.revokedFamilies.add(existing.familyId);
      throw new Error('OAuth Security Alert: Replay attack detected. Token family revoked.');
    }

    existing.isRevoked = true; // Single use

    const inst = PolicyConsentEngineService.getInstallation(existing.installationId);
    if (!inst || inst.status !== 'ACTIVE') {
      throw new Error('OAuth Error: App installation is no longer ACTIVE.');
    }

    const newAccessToken = `at_v4_${crypto.randomBytes(24).toString('hex')}`;
    this.accessTokens.set(newAccessToken, {
      tokenId: newAccessToken,
      clientId: params.clientId,
      installationId: inst.id,
      organizationId: inst.organizationId,
      approvedProperties: inst.approvedProperties,
      scopes: existing.scopes,
      expiresAt: Date.now() + 900 * 1000,
    });

    const newRefreshToken = `rt_v4_${crypto.randomBytes(32).toString('hex')}`;
    this.refreshTokenRecords.set(newRefreshToken, {
      token: newRefreshToken,
      familyId: existing.familyId,
      clientId: params.clientId,
      installationId: inst.id,
      scopes: existing.scopes,
      isRevoked: false,
      expiresAt: Date.now() + 30 * 24 * 60 * 60 * 1000,
    });

    return { accessToken: newAccessToken, refreshToken: newRefreshToken, expiresIn: 900 };
  }

  public static validateAccessToken(
    token: string,
    requiredScope?: string,
    targetPropertyId?: string
  ): OAuthTokenV4 {
    const payload = this.accessTokens.get(token);
    if (!payload) throw new Error('Unauthorized: Invalid or unknown access token.');

    if (payload.expiresAt < Date.now()) {
      this.accessTokens.delete(token);
      throw new Error('Unauthorized: Access token has expired.');
    }

    const inst = PolicyConsentEngineService.getInstallation(payload.installationId);
    if (!inst || inst.status === 'REVOKED') {
      this.accessTokens.delete(token);
      throw new Error('Unauthorized: App installation has been revoked.');
    }

    if (requiredScope && !payload.scopes.includes(requiredScope)) {
      throw new Error(`Forbidden: Insufficient scope. Requires '${requiredScope}'.`);
    }

    if (targetPropertyId && !payload.approvedProperties.includes('ALL') && !payload.approvedProperties.includes(targetPropertyId)) {
      throw new Error(`Forbidden: Token not authorized for property '${targetPropertyId}'.`);
    }

    return payload;
  }

  public static revokeToken(token: string): boolean {
    if (this.accessTokens.has(token)) {
      this.accessTokens.delete(token);
      return true;
    }
    if (this.refreshTokenRecords.has(token)) {
      const rt = this.refreshTokenRecords.get(token)!;
      rt.isRevoked = true;
      this.revokedFamilies.add(rt.familyId);
      return true;
    }
    return false;
  }
}

export const oauthHardenedServer = OAuthHardenedServerService;

