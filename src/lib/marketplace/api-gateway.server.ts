// AI HOTEL OS — PHASE 8
// Public Developer API Gateway: Scopes, Quotas, Rate Limiting & Error Standardization

import { OAuthServerService, AccessTokenPayload } from './oauth-server.server';

export interface ApiRateLimitBucket {
  clientId: string;
  windowStart: number;
  count: number;
}

export class ApiGatewayService {
  private static rateLimits: Map<string, ApiRateLimitBucket> = new Map();
  private static maxRequestsPerMinute = 120;

  public static reset(): void {
    this.rateLimits.clear();
  }

  public static setRateLimit(maxRequests: number): void {
    this.maxRequestsPerMinute = maxRequests;
  }

  /**
   * Enforces rate limiting per clientId per 60-second window
   */
  public static checkRateLimit(clientId: string): { allowed: boolean; remaining: number } {
    const now = Date.now();
    const windowSize = 60 * 1000;

    let bucket = this.rateLimits.get(clientId);
    if (!bucket || now - bucket.windowStart > windowSize) {
      bucket = { clientId, windowStart: now, count: 1 };
      this.rateLimits.set(clientId, bucket);
      return { allowed: true, remaining: this.maxRequestsPerMinute - 1 };
    }

    if (bucket.count >= this.maxRequestsPerMinute) {
      return { allowed: false, remaining: 0 };
    }

    bucket.count++;
    return { allowed: true, remaining: this.maxRequestsPerMinute - bucket.count };
  }

  /**
   * Ingress request gatekeeper
   */
  public static processRequest(params: {
    bearerToken: string;
    requiredScope: string;
    targetPropertyId?: string;
  }): {
    success: boolean;
    tokenPayload?: AccessTokenPayload;
    error?: { error: string; error_description: string; status: number };
    correlationId: string;
  } {
    const correlationId = `req_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;

    try {
      const payload = OAuthServerService.validateToken(
        params.bearerToken,
        params.requiredScope,
        params.targetPropertyId
      );

      const rateCheck = this.checkRateLimit(payload.clientId);
      if (!rateCheck.allowed) {
        return {
          success: false,
          error: {
            error: 'rate_limit_exceeded',
            error_description: 'Rate limit of 120 requests/minute exceeded for this client.',
            status: 429,
          },
          correlationId,
        };
      }

      return {
        success: true,
        tokenPayload: payload,
        correlationId,
      };
    } catch (err: any) {
      const isForbidden = err.message?.includes('Forbidden');
      return {
        success: false,
        error: {
          error: isForbidden ? 'insufficient_scope' : 'invalid_token',
          error_description: err.message,
          status: isForbidden ? 403 : 401,
        },
        correlationId,
      };
    }
  }
}
