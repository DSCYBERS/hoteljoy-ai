/**
 * Phase 16: Integration Operations Center & Connector Health Network
 * Tracks connectivity, circuit breakers, and dead-letter quarantine for OTAs, payment gateways, locks, and hardware.
 */

export type IntegrationCategory = 'OTA' | 'PAYMENT' | 'LOCK' | 'GATEWAY' | 'ERP';
export type ConnectorStatus = 'HEALTHY' | 'DEGRADED' | 'DOWN' | 'MAINTENANCE';
export type CircuitBreakerState = 'CLOSED' | 'HALF_OPEN' | 'OPEN';

export interface IntegrationSignal {
  propertyId: string;
  category: IntegrationCategory;
  providerName: string;
  status: ConnectorStatus;
  consecutiveFailures: number;
  circuitBreakerState: CircuitBreakerState;
  lastSuccessfulSync?: string;
  errorDetail?: string;
  updatedAt: string;
}

export interface DeadLetterPayload {
  id: string;
  propertyId: string;
  category: IntegrationCategory;
  providerName: string;
  rawPayload: Record<string, unknown>;
  errorMessage: string;
  quarantinedAt: string;
  isReplayed: boolean;
  replayedAt?: string;
}

const FAILURE_THRESHOLD = 5;

class IntegrationOperationsCenter {
  private connectors = new Map<string, IntegrationSignal>(); // key = propertyId:category:providerName
  private deadLetters: DeadLetterPayload[] = [];

  private getKey(propertyId: string, category: IntegrationCategory, provider: string): string {
    return `${propertyId}:${category}:${provider.toUpperCase()}`;
  }

  public registerOrUpdateConnector(params: {
    propertyId: string;
    category: IntegrationCategory;
    providerName: string;
    isSuccess: boolean;
    errorDetail?: string;
  }): IntegrationSignal {
    const key = this.getKey(params.propertyId, params.category, params.providerName);
    let conn = this.connectors.get(key);

    const nowIso = new Date().toISOString();

    if (!conn) {
      conn = {
        propertyId: params.propertyId,
        category: params.category,
        providerName: params.providerName,
        status: params.isSuccess ? 'HEALTHY' : 'DEGRADED',
        consecutiveFailures: params.isSuccess ? 0 : 1,
        circuitBreakerState: 'CLOSED',
        lastSuccessfulSync: params.isSuccess ? nowIso : undefined,
        errorDetail: params.errorDetail,
        updatedAt: nowIso,
      };
      this.connectors.set(key, conn);
      return conn;
    }

    if (params.isSuccess) {
      conn.consecutiveFailures = 0;
      conn.lastSuccessfulSync = nowIso;
      conn.errorDetail = undefined;
      conn.updatedAt = nowIso;

      if (conn.circuitBreakerState === 'HALF_OPEN') {
        conn.circuitBreakerState = 'CLOSED';
        conn.status = 'HEALTHY';
      } else if (conn.circuitBreakerState === 'CLOSED') {
        conn.status = 'HEALTHY';
      }
    } else {
      conn.consecutiveFailures += 1;
      conn.errorDetail = params.errorDetail ?? 'Unknown connector communication error';
      conn.updatedAt = nowIso;

      if (conn.consecutiveFailures >= FAILURE_THRESHOLD) {
        conn.circuitBreakerState = 'OPEN';
        conn.status = 'DOWN';
      } else {
        conn.status = 'DEGRADED';
      }
    }

    return conn;
  }

  public tripCircuitBreaker(params: {
    propertyId: string;
    category: IntegrationCategory;
    providerName: string;
    reason: string;
  }): IntegrationSignal {
    const key = this.getKey(params.propertyId, params.category, params.providerName);
    let conn = this.connectors.get(key);

    if (!conn) {
      conn = {
        propertyId: params.propertyId,
        category: params.category,
        providerName: params.providerName,
        status: 'DOWN',
        consecutiveFailures: FAILURE_THRESHOLD,
        circuitBreakerState: 'OPEN',
        errorDetail: params.reason,
        updatedAt: new Date().toISOString(),
      };
      this.connectors.set(key, conn);
      return conn;
    }

    conn.circuitBreakerState = 'OPEN';
    conn.status = 'DOWN';
    conn.errorDetail = `Manually tripped: ${params.reason}`;
    conn.updatedAt = new Date().toISOString();
    return conn;
  }

  public resetCircuitBreaker(params: {
    propertyId: string;
    category: IntegrationCategory;
    providerName: string;
  }): IntegrationSignal {
    const key = this.getKey(params.propertyId, params.category, params.providerName);
    const conn = this.connectors.get(key);
    if (!conn) {
      throw new Error(`Connector ${key} not registered`);
    }

    conn.circuitBreakerState = 'HALF_OPEN';
    conn.consecutiveFailures = 0;
    conn.status = 'DEGRADED';
    conn.errorDetail = 'Reset to HALF_OPEN probe state';
    conn.updatedAt = new Date().toISOString();
    return conn;
  }

  public quarantinePayload(params: {
    propertyId: string;
    category: IntegrationCategory;
    providerName: string;
    rawPayload: Record<string, unknown>;
    errorMessage: string;
  }): DeadLetterPayload {
    const dlq: DeadLetterPayload = {
      id: `dlq_${Math.random().toString(36).substring(2, 11)}`,
      propertyId: params.propertyId,
      category: params.category,
      providerName: params.providerName,
      rawPayload: params.rawPayload,
      errorMessage: params.errorMessage,
      quarantinedAt: new Date().toISOString(),
      isReplayed: false,
    };

    this.deadLetters.push(dlq);
    return dlq;
  }

  public replayDeadLetter(deadLetterId: string): DeadLetterPayload {
    const item = this.deadLetters.find((d) => d.id === deadLetterId);
    if (!item) {
      throw new Error(`Dead letter record ${deadLetterId} not found`);
    }

    item.isReplayed = true;
    item.replayedAt = new Date().toISOString();
    return item;
  }

  public getPropertyConnectors(propertyId: string): IntegrationSignal[] {
    return Array.from(this.connectors.values()).filter((c) => c.propertyId === propertyId);
  }

  public getDeadLetters(propertyId?: string): DeadLetterPayload[] {
    if (!propertyId) return [...this.deadLetters];
    return this.deadLetters.filter((d) => d.propertyId === propertyId);
  }

  public reset(): void {
    this.connectors.clear();
    this.deadLetters = [];
  }
}

export const integrationOperationsCenter = new IntegrationOperationsCenter();
