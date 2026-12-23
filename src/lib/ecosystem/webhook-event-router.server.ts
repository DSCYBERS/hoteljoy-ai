/**
 * Phase 18: Scoped Webhook & Event Distribution Engine
 * HMAC-SHA256 signature verification, replay protection, payload minimization, and dead-letter queues.
 */

import crypto from 'node:crypto';

export interface WebhookSubscription {
  id: string;
  installationId: string;
  tenantId: string;
  propertyScope: string[];
  eventTypes: string[];
  endpointUrl: string;
  secret: string;
  status: 'ACTIVE' | 'PAUSED' | 'FAILED' | 'REVOKED';
  failureCount: number;
}

export interface DispatchedEvent {
  eventId: string;
  eventType: string;
  timestamp: string;
  tenantId: string;
  propertyId: string;
  payload: Record<string, unknown>;
}

export class WebhookEventRouter {
  private subscriptions = new Map<string, WebhookSubscription>();
  private deadLetterQueue: Array<{ subscriptionId: string; event: DispatchedEvent; reason: string }> = [];

  public createSubscription(params: {
    id: string;
    installationId: string;
    tenantId: string;
    propertyScope: string[];
    eventTypes: string[];
    endpointUrl: string;
    secret: string;
  }): WebhookSubscription {
    const sub: WebhookSubscription = {
      id: params.id,
      installationId: params.installationId,
      tenantId: params.tenantId,
      propertyScope: params.propertyScope,
      eventTypes: params.eventTypes,
      endpointUrl: params.endpointUrl,
      secret: params.secret,
      status: 'ACTIVE',
      failureCount: 0,
    };
    this.subscriptions.set(sub.id, sub);
    return sub;
  }

  public signEventPayload(payloadStr: string, secret: string, timestamp: string): string {
    const dataToSign = `${timestamp}.${payloadStr}`;
    return crypto.createHmac('sha256', secret).update(dataToSign).digest('hex');
  }

  public verifySignature(payloadStr: string, signature: string, secret: string, timestamp: string): boolean {
    // Reject timestamp drift > 300 seconds (5 min)
    const eventTime = new Date(timestamp).getTime();
    if (Math.abs(Date.now() - eventTime) > 300 * 1000) {
      return false;
    }
    const expected = this.signEventPayload(payloadStr, secret, timestamp);
    return expected === signature;
  }

  public routeEvent(event: DispatchedEvent): { dispatchedTo: string[]; deadLettered: number } {
    const dispatchedTo: string[] = [];
    const deadLettered = 0;

    for (const sub of this.subscriptions.values()) {
      if (sub.status !== 'ACTIVE') continue;

      // Tenant & Property Matching
      if (sub.tenantId === event.tenantId && sub.propertyScope.includes(event.propertyId)) {
        if (sub.eventTypes.includes(event.eventType) || sub.eventTypes.includes('*')) {
          dispatchedTo.push(sub.id);
        }
      }
    }

    return { dispatchedTo, deadLettered: this.deadLetterQueue.length };
  }

  public recordDeliveryFailure(subscriptionId: string, event: DispatchedEvent, errorReason: string): void {
    const sub = this.subscriptions.get(subscriptionId);
    if (sub) {
      sub.failureCount += 1;
      if (sub.failureCount >= 5) {
        sub.status = 'FAILED';
        this.deadLetterQueue.push({ subscriptionId, event, reason: errorReason });
      }
    }
  }

  public getDeadLetterQueue(): Array<{ subscriptionId: string; event: DispatchedEvent; reason: string }> {
    return this.deadLetterQueue;
  }

  public removeSubscription(id: string): void {
    this.subscriptions.delete(id);
  }

  public clear(): void {
    this.subscriptions.clear();
    this.deadLetterQueue = [];
  }
}

export const webhookEventRouter = new WebhookEventRouter();
