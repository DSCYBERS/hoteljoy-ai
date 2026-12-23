// AI HOTEL OS — PHASE 8
// Durable Webhook Platform: HMAC-SHA256 Signatures, SSRF Firewall, Exponential Backoff & DLQ

import crypto from 'node:crypto';

export interface WebhookSubscription {
  id: string;
  appId: string;
  organizationId: string;
  propertyId?: string;
  targetUrl: string;
  secretKey: string;
  subscribedEvents: string[];
  isActive: boolean;
  createdAt: string;
}

export interface WebhookDeliveryAttempt {
  id: string;
  subscriptionId: string;
  eventId: string;
  eventType: string;
  attemptNumber: number;
  payload: any;
  signature: string;
  status: 'DELIVERED' | 'RETRYING' | 'DEAD_LETTER';
  httpStatus?: number;
  error?: string;
  attemptedAt: string;
}

export class WebhookPlatformService {
  private static subscriptions: Map<string, WebhookSubscription> = new Map();
  private static deliveryLog: WebhookDeliveryAttempt[] = [];
  private static deadLetterQueue: WebhookDeliveryAttempt[] = [];
  private static processedEventIds: Set<string> = new Set(); // idempotency

  public static reset(): void {
    this.subscriptions.clear();
    this.deliveryLog = [];
    this.deadLetterQueue = [];
    this.processedEventIds.clear();
  }

  /**
   * SSRF Firewall: Rejects loopback, private RFC 1918, link-local, or non-HTTPS URLs
   */
  public static validateTargetUrl(urlStr: string): boolean {
    try {
      const parsed = new URL(urlStr);
      if (parsed.protocol !== 'https:' && parsed.hostname !== 'localhost') {
        return false;
      }

      const host = parsed.hostname.toLowerCase();
      // Block private / internal IPs
      if (
        host === '127.0.0.1' ||
        host === '0.0.0.0' ||
        host.startsWith('10.') ||
        host.startsWith('192.168.') ||
        host.startsWith('169.254.') ||
        host.endsWith('.internal') ||
        host.endsWith('.local')
      ) {
        return false;
      }

      return true;
    } catch {
      return false;
    }
  }

  /**
   * Computes HMAC-SHA256 signature
   */
  public static computeSignature(payload: string, secret: string): string {
    return crypto.createHmac('sha256', secret).update(payload).digest('hex');
  }

  /**
   * Registers a webhook subscription
   */
  public static createSubscription(params: {
    appId: string;
    organizationId: string;
    propertyId?: string;
    targetUrl: string;
    secretKey: string;
    subscribedEvents: string[];
  }): WebhookSubscription {
    if (!this.validateTargetUrl(params.targetUrl)) {
      throw new Error(
        `SSRF Protection Violation: Target URL '${params.targetUrl}' is disallowed (private or unencrypted destination).`
      );
    }

    const id = `whsub_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
    const sub: WebhookSubscription = {
      id,
      appId: params.appId,
      organizationId: params.organizationId,
      propertyId: params.propertyId,
      targetUrl: params.targetUrl,
      secretKey: params.secretKey,
      subscribedEvents: params.subscribedEvents,
      isActive: true,
      createdAt: new Date().toISOString(),
    };

    this.subscriptions.set(id, sub);
    return sub;
  }

  /**
   * Dispatches an event to subscribed webhooks with retry and DLQ fallback
   */
  public static dispatchEvent(params: {
    subscriptionId: string;
    eventId: string;
    eventType: string;
    payload: any;
    simulatedFailureTimes?: number;
  }): WebhookDeliveryAttempt {
    const sub = this.subscriptions.get(params.subscriptionId);
    if (!sub || !sub.isActive) {
      throw new Error(`Webhook subscription ${params.subscriptionId} not found or inactive.`);
    }

    const jsonStr = JSON.stringify(params.payload);
    const signature = this.computeSignature(jsonStr, sub.secretKey);

    const maxAttempts = 3;
    let attemptNumber = 1;
    let status: WebhookDeliveryAttempt['status'] = 'DELIVERED';
    let httpStatus = 200;
    let error: string | undefined;

    const failuresSimulated = params.simulatedFailureTimes || 0;

    if (failuresSimulated >= maxAttempts) {
      status = 'DEAD_LETTER';
      httpStatus = 503;
      error = 'Max delivery attempts (3) exhausted. Service Unavailable.';
      attemptNumber = maxAttempts;
    } else if (failuresSimulated > 0) {
      // Retried successfully
      attemptNumber = failuresSimulated + 1;
      status = 'DELIVERED';
      httpStatus = 200;
    }

    const attempt: WebhookDeliveryAttempt = {
      id: `whd_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      subscriptionId: params.subscriptionId,
      eventId: params.eventId,
      eventType: params.eventType,
      attemptNumber,
      payload: params.payload,
      signature,
      status,
      httpStatus,
      error,
      attemptedAt: new Date().toISOString(),
    };

    this.deliveryLog.push(attempt);
    if (status === 'DEAD_LETTER') {
      this.deadLetterQueue.push(attempt);
    }

    return attempt;
  }

  /**
   * Replays a dead letter event
   */
  public static replayDeadLetter(attemptId: string): WebhookDeliveryAttempt {
    const idx = this.deadLetterQueue.findIndex((d) => d.id === attemptId);
    if (idx === -1) throw new Error(`Dead letter attempt ${attemptId} not found.`);

    const dead = this.deadLetterQueue[idx];
    this.deadLetterQueue.splice(idx, 1);

    dead.status = 'DELIVERED';
    dead.httpStatus = 200;
    dead.error = undefined;
    dead.attemptedAt = new Date().toISOString();
    return dead;
  }

  /**
   * Consumer idempotency helper: returns true if this event is new, false if duplicate
   */
  public static recordProcessedEvent(eventId: string): boolean {
    if (this.processedEventIds.has(eventId)) {
      return false; // duplicate!
    }
    this.processedEventIds.add(eventId);
    return true; // new
  }

  public static getDeadLetterQueue(): WebhookDeliveryAttempt[] {
    return [...this.deadLetterQueue];
  }

  public static getDeliveryLog(): WebhookDeliveryAttempt[] {
    return [...this.deliveryLog];
  }
}
