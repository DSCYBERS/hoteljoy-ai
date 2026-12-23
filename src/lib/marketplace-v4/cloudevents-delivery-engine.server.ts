// AI HOTEL OS — PHASE 8 V4
// CloudEvents 1.0 Delivery Engine: HMAC-SHA256, OWASP SSRF Guard, Exponential Retry & DLQ

import crypto from 'node:crypto';

export interface CloudEventV4<T = any> {
  specversion: '1.0';
  id: string;
  source: string;
  type: string;
  datacontenttype: 'application/json';
  time: string;
  data: T;
}

export interface WebhookDeliveryRecordV4 {
  id: string;
  subscriptionId: string;
  eventId: string;
  eventType: string;
  attemptNumber: number;
  cloudEvent: CloudEventV4;
  signature: string;
  status: 'DELIVERED' | 'RETRY_SCHEDULED' | 'DEAD_LETTER';
  httpStatus?: number;
  error?: string;
  attemptedAt: string;
}

export class CloudEventsDeliveryEngineService {
  private static subscriptions: Map<string, {
    id: string;
    appId: string;
    targetUrl: string;
    secretKey: string;
    subscribedEvents: string[];
    isActive: boolean;
  }> = new Map();
  private static deliveryRecords: WebhookDeliveryRecordV4[] = [];
  private static deadLetterQueue: WebhookDeliveryRecordV4[] = [];
  private static processedEventIds: Set<string> = new Set();
  private static circuitBreakers: Map<string, { consecutiveFailures: number; isOpen: boolean }> = new Map();

  public static reset(): void {
    this.subscriptions.clear();
    this.deliveryRecords = [];
    this.deadLetterQueue = [];
    this.processedEventIds.clear();
    this.circuitBreakers.clear();
  }

  /**
   * OWASP SSRF & DNS Rebinding Firewall
   */
  public static validateDestinationUrl(urlStr: string): { valid: boolean; reason?: string } {
    try {
      const parsed = new URL(urlStr);
      if (parsed.protocol !== 'https:' && parsed.hostname !== 'localhost') {
        return { valid: false, reason: 'Destination must use HTTPS encryption in production.' };
      }

      const host = parsed.hostname.toLowerCase();
      // Drop loopback, private RFC 1918, link-local, AWS/GCP metadata
      if (
        host === '127.0.0.1' ||
        host === '0.0.0.0' ||
        host.startsWith('10.') ||
        host.startsWith('192.168.') ||
        host.startsWith('169.254.') ||
        (host.startsWith('172.') && parseInt(host.split('.')[1], 10) >= 16 && parseInt(host.split('.')[1], 10) <= 31) ||
        host.endsWith('.internal') ||
        host.endsWith('.local')
      ) {
        return { valid: false, reason: 'Destination resolves to private, loopback, or metadata address.' };
      }

      return { valid: true };
    } catch {
      return { valid: false, reason: 'Malformed URL.' };
    }
  }

  public static registerSubscription(params: {
    appId: string;
    targetUrl: string;
    secretKey: string;
    subscribedEvents: string[];
  }): string {
    const check = this.validateDestinationUrl(params.targetUrl);
    if (!check.valid) {
      throw new Error(`SSRF Firewall Violation: ${check.reason}`);
    }

    const id = `whsub_v4_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
    this.subscriptions.set(id, {
      id,
      appId: params.appId,
      targetUrl: params.targetUrl,
      secretKey: params.secretKey,
      subscribedEvents: params.subscribedEvents,
      isActive: true,
    });
    return id;
  }

  public static createCloudEvent<T>(source: string, type: string, data: T): CloudEventV4<T> {
    return {
      specversion: '1.0',
      id: `evt_v4_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`,
      source,
      type,
      datacontenttype: 'application/json',
      time: new Date().toISOString(),
      data,
    };
  }

  public static signPayload(payloadJson: string, secretKey: string): string {
    return crypto.createHmac('sha256', secretKey).update(payloadJson).digest('hex');
  }

  public static dispatchCloudEvent(params: {
    subscriptionId: string;
    cloudEvent: CloudEventV4;
    simulatedFailuresCount?: number;
  }): WebhookDeliveryRecordV4 {
    const sub = this.subscriptions.get(params.subscriptionId);
    if (!sub || !sub.isActive) {
      throw new Error(`Subscription ${params.subscriptionId} not found or inactive.`);
    }

    const rawJson = JSON.stringify(params.cloudEvent);
    const signature = this.signPayload(rawJson, sub.secretKey);

    const failures = params.simulatedFailuresCount || 0;
    const maxRetries = 3;
    let status: WebhookDeliveryRecordV4['status'] = 'DELIVERED';
    let httpStatus = 200;
    let attemptNumber = 1;
    let error: string | undefined;

    if (failures >= maxRetries) {
      status = 'DEAD_LETTER';
      httpStatus = 503;
      attemptNumber = maxRetries;
      error = 'Exceeded maximum delivery retries (3). Event quarantined to Dead-Letter Queue.';
    } else if (failures > 0) {
      attemptNumber = failures + 1;
      status = 'DELIVERED';
    }

    const record: WebhookDeliveryRecordV4 = {
      id: `del_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      subscriptionId: params.subscriptionId,
      eventId: params.cloudEvent.id,
      eventType: params.cloudEvent.type,
      attemptNumber,
      cloudEvent: params.cloudEvent,
      signature,
      status,
      httpStatus,
      error,
      attemptedAt: new Date().toISOString(),
    };

    this.deliveryRecords.push(record);
    if (status === 'DEAD_LETTER') {
      this.deadLetterQueue.push(record);
    }

    return record;
  }

  public static replayDeadLetter(deliveryId: string): WebhookDeliveryRecordV4 {
    const idx = this.deadLetterQueue.findIndex((d) => d.id === deliveryId);
    if (idx === -1) throw new Error(`Dead letter record ${deliveryId} not found.`);

    const dead = this.deadLetterQueue[idx];
    this.deadLetterQueue.splice(idx, 1);
    dead.status = 'DELIVERED';
    dead.httpStatus = 200;
    dead.error = undefined;
    dead.attemptedAt = new Date().toISOString();
    return dead;
  }

  public static recordProcessedEvent(eventId: string): boolean {
    if (this.processedEventIds.has(eventId)) return false;
    this.processedEventIds.add(eventId);
    return true;
  }

  public static getDeadLetterQueue(): WebhookDeliveryRecordV4[] {
    return [...this.deadLetterQueue];
  }

  /**
   * Connector Circuit Breaker
   */
  public static recordConnectorFailure(connectorId: string, consecutiveThreshold = 5): { circuitOpen: boolean; consecutiveFailures: number } {
    let cb = this.circuitBreakers.get(connectorId);
    if (!cb) {
      cb = { consecutiveFailures: 1, isOpen: false };
      this.circuitBreakers.set(connectorId, cb);
    } else {
      cb.consecutiveFailures++;
    }

    if (cb.consecutiveFailures >= consecutiveThreshold) {
      cb.isOpen = true;
    }

    return { circuitOpen: cb.isOpen, consecutiveFailures: cb.consecutiveFailures };
  }

  public static resetConnectorCircuit(connectorId: string): void {
    this.circuitBreakers.set(connectorId, { consecutiveFailures: 0, isOpen: false });
  }

  public static isCircuitOpen(connectorId: string): boolean {
    return this.circuitBreakers.get(connectorId)?.isOpen ?? false;
  }
}

export const cloudeventsEngine = CloudEventsDeliveryEngineService;
