# Phase 8 — Integration Contracts & Connector SDK
## Standardized External Connectors, Health Probes & Circuit Breakers

### 1. Connector Interface Definition

```typescript
export interface ExternalConnectorAdapter {
  connectorId: string;
  providerName: string;
  providerCategory:
    | 'ACCOUNTING'
    | 'PAYMENT'
    | 'DOOR_LOCK'
    | 'MESSAGING'
    | 'POS_PERIPHERAL'
    | 'ENERGY_MANAGEMENT';
  version: string;
  supportedRegions: string[];

  // Health and connectivity
  healthCheck(): Promise<{ isHealthy: boolean; latencyMs: number; statusMessage?: string }>;
  validateConnection(credentials: Record<string, string>): Promise<boolean>;

  // Lifecycle
  configure(propertyId: string, settings: Record<string, any>): Promise<void>;
  revoke(propertyId: string): Promise<void>;

  // Dispatch & execution
  handleEvent(event: OutboxEvent): Promise<{ acknowledged: boolean; externalRefId?: string }>;
  executeAuthorizedAction(action: string, payload: any): Promise<any>;
}
```

### 2. Circuit Breaker & Resilient Outage Handling

- If a third-party partner service returns consecutive `5xx` errors or times out over 5 requests within 60 seconds:
  - Circuit transitions to `OPEN`.
  - Inbound and outbound events are held in the durable queue (up to 72 hours).
  - Internal hotel PMS, front desk, and direct bookings continue operations without interruption.
  - After 120 seconds, circuit enters `HALF_OPEN` with single trial requests.
  - On success, circuit resets to `CLOSED`.
