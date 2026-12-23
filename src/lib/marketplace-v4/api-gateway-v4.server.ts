// AI HOTEL OS — PHASE 8 V4
// Tenant-Scoped Public API Gateway: RFC 9457 Problem Details, Cursor Pagination, Leader Fencing & Regional Data Sovereignty

import { OAuthHardenedServerService, OAuthTokenV4 } from './oauth-hardened-server.server';

export interface ProblemDetailsRFC9457 {
  type: string;
  title: string;
  status: number;
  detail: string;
  instance: string;
  correlation_id: string;
  timestamp: string;
}

export interface FxRateProvenance {
  baseCurrency: string;
  quoteCurrency: string;
  rate: number;
  providerTag: string;
  recordedAt: string;
}

export class ApiGatewayV4Service {
  private static rateLimits: Map<string, { windowStart: number; count: number }> = new Map();
  private static maxRequestsPerMinute = 120;
  private static propertyLeaders: Map<string, { region: string; epoch: number }> = new Map();
  private static fxProvenanceRates: Map<string, FxRateProvenance> = new Map();

  public static reset(): void {
    this.rateLimits.clear();
    this.propertyLeaders.clear();
    this.fxProvenanceRates.clear();
    this.maxRequestsPerMinute = 120;
  }

  public static setRateLimit(maxRequests: number): void {
    this.maxRequestsPerMinute = maxRequests;
  }

  public static checkRateLimit(clientId: string): { allowed: boolean; remaining: number } {
    const now = Date.now();
    const windowSize = 60 * 1000;

    let bucket = this.rateLimits.get(clientId);
    if (!bucket || now - bucket.windowStart > windowSize) {
      bucket = { windowStart: now, count: 1 };
      this.rateLimits.set(clientId, bucket);
      return { allowed: true, remaining: this.maxRequestsPerMinute - 1 };
    }

    if (bucket.count >= this.maxRequestsPerMinute) {
      return { allowed: false, remaining: 0 };
    }

    bucket.count++;
    return { allowed: true, remaining: this.maxRequestsPerMinute - bucket.count };
  }

  public static processIngress(params: {
    bearerToken: string;
    requiredScope: string;
    targetPropertyId?: string;
    endpoint: string;
  }): {
    success: boolean;
    tokenPayload?: OAuthTokenV4;
    problem?: ProblemDetailsRFC9457;
    correlationId: string;
  } {
    const correlationId = `req_v4_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
    const timestamp = new Date().toISOString();

    try {
      const payload = OAuthHardenedServerService.validateAccessToken(
        params.bearerToken,
        params.requiredScope,
        params.targetPropertyId
      );

      const rateCheck = this.checkRateLimit(payload.clientId);
      if (!rateCheck.allowed) {
        return {
          success: false,
          problem: {
            type: 'https://api.hoteljoy.ai/errors/rate_limit_exceeded',
            title: 'Rate Limit Exceeded',
            status: 429,
            detail: `Quota of ${this.maxRequestsPerMinute} requests per minute exceeded.`,
            instance: params.endpoint,
            correlation_id: correlationId,
            timestamp,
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
        problem: {
          type: isForbidden
            ? 'https://api.hoteljoy.ai/errors/insufficient_scope'
            : 'https://api.hoteljoy.ai/errors/invalid_token',
          title: isForbidden ? 'Forbidden' : 'Unauthorized',
          status: isForbidden ? 403 : 401,
          detail: err.message || 'Authentication error',
          instance: params.endpoint,
          correlation_id: correlationId,
          timestamp,
        },
        correlationId,
      };
    }
  }

  /**
   * Cursor pagination helper
   */
  public static paginate<T extends { id: string }>(params: {
    items: T[];
    limit?: number;
    cursor?: string;
  }): {
    data: T[];
    nextCursor: string | null;
    total: number;
  } {
    const limit = Math.min(Math.max(params.limit || 25, 1), 100);
    let startIndex = 0;

    if (params.cursor) {
      const foundIdx = params.items.findIndex((i) => i.id === params.cursor);
      if (foundIdx !== -1) {
        startIndex = foundIdx + 1;
      }
    }

    const sliced = params.items.slice(startIndex, startIndex + limit);
    const nextCursor = startIndex + limit < params.items.length ? sliced[sliced.length - 1].id : null;

    return {
      data: sliced,
      nextCursor,
      total: params.items.length,
    };
  }

  /**
   * Single Authoritative Writer per Property Invariant
   */
  public static setAuthoritativeWriter(propertyId: string, region: string): number {
    const epoch = 1;
    this.propertyLeaders.set(propertyId, { region, epoch });
    return epoch;
  }

  public static getAuthoritativeLeader(propertyId: string): { region: string; epoch: number } | undefined {
    return this.propertyLeaders.get(propertyId);
  }

  public static failoverRegion(propertyId: string, targetRegion: string): number {
    const current = this.propertyLeaders.get(propertyId) || { region: 'eu-central-1', epoch: 1 };
    const newEpoch = current.epoch + 1;
    this.propertyLeaders.set(propertyId, { region: targetRegion, epoch: newEpoch });
    return newEpoch;
  }

  public static verifyLeaderWrite(propertyId: string, writeEpoch: number): { valid: boolean; reason?: string } {
    const leader = this.propertyLeaders.get(propertyId);
    if (!leader) {
      return { valid: false, reason: `No active leader registered for property '${propertyId}'.` };
    }
    if (writeEpoch < leader.epoch) {
      return {
        valid: false,
        reason: `LeaderFencingViolation: Stale epoch ${writeEpoch}. Active leader epoch is ${leader.epoch}.`
      };
    }
    return { valid: true };
  }

  /**
   * GDPR Sovereign Data Transfer Boundaries
   */
  public static verifyGdprTransfer(params: {
    sourceRegion: string;
    targetRegion: string;
    standardContractualClausesExecuted: boolean;
  }): { allowed: boolean; reason?: string } {
    if (params.sourceRegion === 'EU' && params.targetRegion !== 'EU') {
      if (!params.standardContractualClausesExecuted) {
        return {
          allowed: false,
          reason: 'GDPR Transfer Blocked: Cross-border transfer outside EU requires executed Standard Contractual Clauses (SCC).'
        };
      }
    }
    return { allowed: true };
  }

  /**
   * Operational timezone business date calculation
   */
  public static calculateBusinessDate(timezone: string, timestamp: Date = new Date()): string {
    const formatter = new Intl.DateTimeFormat('en-CA', {
      timeZone: timezone,
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
    });
    return formatter.format(timestamp);
  }

  /**
   * Exact multi-currency precision (JPY zero decimal vs EUR/USD 2 decimals)
   */
  public static formatCurrencyPrecision(amount: number, currency: string): {
    amountInUnits: number;
    amountInMinorUnits: number;
    isZeroDecimal: boolean;
  } {
    const zeroDecimalCurrencies = ['JPY', 'KRW', 'VND'];
    const isZeroDecimal = zeroDecimalCurrencies.includes(currency.toUpperCase());

    if (isZeroDecimal) {
      return {
        amountInUnits: Math.round(amount),
        amountInMinorUnits: Math.round(amount),
        isZeroDecimal: true
      };
    }

    return {
      amountInUnits: amount / 100,
      amountInMinorUnits: Math.round(amount),
      isZeroDecimal: false
    };
  }

  /**
   * Immutable FX provenance rate recording
   */
  public static recordFxProvenance(params: {
    baseCurrency: string;
    quoteCurrency: string;
    rate: number;
    providerTag: string;
  }): FxRateProvenance {
    const pair = `${params.baseCurrency.toUpperCase()}/${params.quoteCurrency.toUpperCase()}`;
    const record: FxRateProvenance = {
      baseCurrency: params.baseCurrency.toUpperCase(),
      quoteCurrency: params.quoteCurrency.toUpperCase(),
      rate: params.rate,
      providerTag: params.providerTag,
      recordedAt: new Date().toISOString()
    };
    this.fxProvenanceRates.set(pair, record);
    return record;
  }

  public static getFxProvenance(base: string, quote: string): FxRateProvenance | undefined {
    return this.fxProvenanceRates.get(`${base.toUpperCase()}/${quote.toUpperCase()}`);
  }
}

export const apiGatewayV4 = ApiGatewayV4Service;
