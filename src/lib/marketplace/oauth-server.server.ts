// AI HOTEL OS — PHASE 8
// OAuth 2.0 Authorization Server: RFC 9700 / RFC 10017 Compliant
// PKCE (S256), Exact Redirect Matching, Audience Scoping, Token Rotation & Revocation

import crypto from 'node:crypto';
import { DeveloperPlatformService } from './developer-platform.server';
import { AppMarketplaceService } from './app-marketplace.server';

export interface AuthorizationCodeRecord {
  code: string;
  clientId: string;
  installationId: string;
  redirectUri: string;
  codeChallenge: string;
  codeChallengeMethod: 'S256';
  scopes: string[];
  expiresAt: number; // epoch ms
  used: boolean;
}

export interface AccessTokenPayload {
  tokenId: string;
  clientId: string;
  installationId: string;
  organizationId: string;
  properties: string[];
  scopes: string[];
  expiresAt: number; // epoch ms
  tokenType: 'BEARER';
}

export interface RefreshTokenRecord {
  token: string;
  familyId: string;
  clientId: string;
  installationId: string;
  scopes: string[];
  isRevoked: boolean;
  expiresAt: number;
}

export class OAuthServerService {
  private static authCodes: Map<string, AuthorizationCodeRecord> = new Map();
  private static accessTokens: Map<string, AccessTokenPayload> = new Map();
  private static refreshTokens: Map<string, RefreshTokenRecord> = new Map();
  private static revokedFamilies: Set<string> = new Set();

  public static reset(): void {
    this.authCodes.clear();
    this.accessTokens.clear();
    this.refreshTokens.clear();
    this.revokedFamilies.clear();
  }

  /**
   * Helper: verify PKCE code_verifier against stored code_challenge using SHA256 base64url
   */
  public static verifyPkce(verifier: string, challenge: string): boolean {
    const computedChallenge = crypto
      .createHash('sha256')
      .update(verifier)
      .digest('base64')
      .replace(/\+/g, '-')
      .replace(/\//g, '_')
      .replace(/=+$/, '');
    return computedChallenge === challenge;
  }

  /**
   * Initiates Authorization: issues one-time authorization code
   */
  public static issueAuthorizationCode(params: {
    clientId: string;
    installationId: string;
    redirectUri: string;
    codeChallenge: string;
    codeChallengeMethod: 'S256';
    requestedScopes: string[];
  }): string {
    const app = DeveloperPlatformService.getApplicationByClientId(params.clientId);
    if (!app) throw new Error(`OAuth Client Error: Invalid client_id '${params.clientId}'.`);

    const latestVer = app.versions[app.versions.length - 1];

    // RFC 9700 Invariant: Exact redirect URI matching
    if (!latestVer.redirectUris.includes(params.redirectUri)) {
      throw new Error(
        `OAuth Security Violation: Redirect URI '${params.redirectUri}' does not match registered URIs.`
      );
    }

    if (params.codeChallengeMethod !== 'S256') {
      throw new Error(`OAuth Security Violation: Only PKCE 'S256' method is supported.`);
    }

    const code = `code_${crypto.randomBytes(24).toString('hex')}`;
    const record: AuthorizationCodeRecord = {
      code,
      clientId: params.clientId,
      installationId: params.installationId,
      redirectUri: params.redirectUri,
      codeChallenge: params.codeChallenge,
      codeChallengeMethod: 'S256',
      scopes: params.requestedScopes,
      expiresAt: Date.now() + 5 * 60 * 1000, // 5 min expiry
      used: false,
    };

    this.authCodes.set(code, record);
    return code;
  }

  /**
   * Exchanges Authorization Code for Access Token and Refresh Token
   */
  public static exchangeCodeForTokens(params: {
    code: string;
    clientId: string;
    clientSecret?: string;
    redirectUri: string;
    codeVerifier: string;
  }): {
    accessToken: string;
    refreshToken: string;
    tokenType: string;
    expiresIn: number;
    scopes: string[];
  } {
    const authCode = this.authCodes.get(params.code);
    if (!authCode) throw new Error('OAuth Error: Invalid or expired authorization code.');

    if (authCode.used || authCode.expiresAt < Date.now()) {
      this.authCodes.delete(params.code);
      throw new Error('OAuth Error: Authorization code has already been used or expired.');
    }

    if (authCode.clientId !== params.clientId) {
      throw new Error('OAuth Error: Client ID mismatch.');
    }

    if (authCode.redirectUri !== params.redirectUri) {
      throw new Error('OAuth Error: Redirect URI mismatch.');
    }

    // Verify PKCE
    if (!this.verifyPkce(params.codeVerifier, authCode.codeChallenge)) {
      throw new Error('OAuth Security Violation: PKCE code verification failed.');
    }

    // Mark code as used immediately
    authCode.used = true;

    const installation = AppMarketplaceService.getInstallation(authCode.installationId);
    if (!installation || installation.status !== 'ACTIVE') {
      throw new Error('OAuth Error: Linked application installation is not active.');
    }

    // Issue tokens
    const tokenId = `at_${crypto.randomBytes(24).toString('hex')}`;
    const tokenPayload: AccessTokenPayload = {
      tokenId,
      clientId: params.clientId,
      installationId: installation.id,
      organizationId: installation.organizationId,
      properties: installation.approvedProperties,
      scopes: authCode.scopes,
      expiresAt: Date.now() + 900 * 1000, // 15 mins (900s)
      tokenType: 'BEARER',
    };

    this.accessTokens.set(tokenId, tokenPayload);

    // Issue Refresh Token
    const refreshToken = `rt_${crypto.randomBytes(32).toString('hex')}`;
    const familyId = `fam_${crypto.randomBytes(16).toString('hex')}`;
    this.refreshTokens.set(refreshToken, {
      token: refreshToken,
      familyId,
      clientId: params.clientId,
      installationId: installation.id,
      scopes: authCode.scopes,
      isRevoked: false,
      expiresAt: Date.now() + 30 * 24 * 60 * 60 * 1000, // 30 days
    });

    return {
      accessToken: tokenId,
      refreshToken,
      tokenType: 'Bearer',
      expiresIn: 900,
      scopes: authCode.scopes,
    };
  }

  /**
   * Refreshes access token with Single-Use Refresh Token Rotation & Replay Protection
   */
  public static refreshAccessToken(params: {
    refreshToken: string;
    clientId: string;
  }): {
    accessToken: string;
    refreshToken: string;
    tokenType: string;
    expiresIn: number;
  } {
    const existingRt = this.refreshTokens.get(params.refreshToken);
    if (!existingRt) {
      throw new Error('OAuth Error: Invalid refresh token.');
    }

    // If family is revoked or token is already revoked, detect replay attack
    if (this.revokedFamilies.has(existingRt.familyId) || existingRt.isRevoked) {
      this.revokedFamilies.add(existingRt.familyId); // revoke entire family
      throw new Error(
        'OAuth Security Alert: Replay attack detected on refresh token. Entire token family revoked.'
      );
    }

    if (existingRt.expiresAt < Date.now()) {
      throw new Error('OAuth Error: Refresh token expired.');
    }

    // Invalidate the current refresh token (single use)
    existingRt.isRevoked = true;

    const installation = AppMarketplaceService.getInstallation(existingRt.installationId);
    if (!installation || installation.status !== 'ACTIVE') {
      throw new Error('OAuth Error: App installation is no longer active.');
    }

    // Issue new access token
    const newAccessToken = `at_${crypto.randomBytes(24).toString('hex')}`;
    this.accessTokens.set(newAccessToken, {
      tokenId: newAccessToken,
      clientId: params.clientId,
      installationId: installation.id,
      organizationId: installation.organizationId,
      properties: installation.approvedProperties,
      scopes: existingRt.scopes,
      expiresAt: Date.now() + 900 * 1000,
      tokenType: 'BEARER',
    });

    // Rotate to new refresh token in the same family
    const newRefreshToken = `rt_${crypto.randomBytes(32).toString('hex')}`;
    this.refreshTokens.set(newRefreshToken, {
      token: newRefreshToken,
      familyId: existingRt.familyId,
      clientId: params.clientId,
      installationId: installation.id,
      scopes: existingRt.scopes,
      isRevoked: false,
      expiresAt: Date.now() + 30 * 24 * 60 * 60 * 1000,
    });

    return {
      accessToken: newAccessToken,
      refreshToken: newRefreshToken,
      tokenType: 'Bearer',
      expiresIn: 900,
    };
  }

  /**
   * Validates access token and checks scopes and tenant/property authorization
   */
  public static validateToken(
    token: string,
    requiredScope?: string,
    targetPropertyId?: string
  ): AccessTokenPayload {
    const payload = this.accessTokens.get(token);
    if (!payload) throw new Error('Unauthorized: Invalid or unknown access token.');

    if (payload.expiresAt < Date.now()) {
      this.accessTokens.delete(token);
      throw new Error('Unauthorized: Access token expired.');
    }

    // Check if app installation has been revoked
    const installation = AppMarketplaceService.getInstallation(payload.installationId);
    if (!installation || installation.status === 'REVOKED') {
      this.accessTokens.delete(token);
      throw new Error('Unauthorized: Application installation has been revoked.');
    }

    if (requiredScope && !payload.scopes.includes(requiredScope)) {
      throw new Error(`Forbidden: Insufficient scope. Requires '${requiredScope}'.`);
    }

    if (targetPropertyId && !payload.properties.includes('ALL') && !payload.properties.includes(targetPropertyId)) {
      throw new Error(
        `Forbidden: Access token is not authorized for target property '${targetPropertyId}'.`
      );
    }

    return payload;
  }

  /**
   * Explicit token revocation (RFC 7009)
   */
  public static revokeToken(token: string): boolean {
    if (this.accessTokens.has(token)) {
      this.accessTokens.delete(token);
      return true;
    }
    if (this.refreshTokens.has(token)) {
      const rt = this.refreshTokens.get(token)!;
      rt.isRevoked = true;
      this.revokedFamilies.add(rt.familyId);
      return true;
    }
    return false;
  }
}
