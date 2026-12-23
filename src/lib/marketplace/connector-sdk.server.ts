// AI HOTEL OS — PHASE 8
// External Connector SDK & Circuit Breaker Engine

export type CircuitBreakerState = 'CLOSED' | 'OPEN' | 'HALF_OPEN';

export interface ConnectorHealth {
  connectorId: string;
  providerName: string;
  circuitState: CircuitBreakerState;
  consecutiveFailures: number;
  lastFailureAt?: string;
  lastSuccessAt?: string;
  isHealthy: boolean;
}

export class ConnectorSdkService {
  private static connectors: Map<string, ConnectorHealth> = new Map();
  private static failureThreshold = 5;

  public static reset(): void {
    this.connectors.clear();
  }

  public static registerConnector(connectorId: string, providerName: string): ConnectorHealth {
    const health: ConnectorHealth = {
      connectorId,
      providerName,
      circuitState: 'CLOSED',
      consecutiveFailures: 0,
      isHealthy: true,
    };
    this.connectors.set(connectorId, health);
    return health;
  }

  /**
   * Records an outbound call attempt through circuit breaker
   */
  public static recordExecution(connectorId: string, success: boolean): ConnectorHealth {
    let conn = this.connectors.get(connectorId);
    if (!conn) {
      conn = this.registerConnector(connectorId, 'External Partner Service');
    }

    if (success) {
      conn.consecutiveFailures = 0;
      conn.circuitState = 'CLOSED';
      conn.isHealthy = true;
      conn.lastSuccessAt = new Date().toISOString();
    } else {
      conn.consecutiveFailures++;
      conn.lastFailureAt = new Date().toISOString();
      if (conn.consecutiveFailures >= this.failureThreshold) {
        conn.circuitState = 'OPEN';
        conn.isHealthy = false;
      }
    }

    return conn;
  }

  /**
   * Asserts whether an outbound request can be dispatched
   */
  public static canDispatch(connectorId: string): boolean {
    const conn = this.connectors.get(connectorId);
    if (!conn) return true;

    if (conn.circuitState === 'OPEN') {
      throw new Error(
        `CircuitBreakerOpenError: Connector '${conn.providerName}' is OPEN due to ${conn.consecutiveFailures} consecutive failures. Partner outage isolated.`
      );
    }
    return true;
  }

  public static getConnectorHealth(connectorId: string): ConnectorHealth | undefined {
    return this.connectors.get(connectorId);
  }
}
