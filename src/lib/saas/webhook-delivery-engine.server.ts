// AI HOTEL OS — PHASE 5 ULTIMATE V3
// Outbound Webhook Delivery Infrastructure, Exponential Backoff & Dead-Letter Queue
import * as crypto from 'crypto';

export interface WebhookDeliveryRecord {
  id: string;
  webhookId: string;
  organizationId: string;
  eventType: string;
  payloadJson: string;
  attemptNumber: number;
  maxAttempts: number;
  status: 'PENDING' | 'SUCCESS' | 'FAILED' | 'DEAD_LETTER';
  lastError?: string;
  nextRetryAt?: string;
  deliveredAt?: string;
  createdAt: string;
}

export class WebhookDeliveryEngine {
  private static deliveryQueue: Map<string, WebhookDeliveryRecord> = new Map();
  private static secretKeys: Map<string, string[]> = new Map(); // webhookId -> [activeSecret, oldSecret]

  static registerWebhookSecret(webhookId: string, primarySecret: string): void {
    this.secretKeys.set(webhookId, [primarySecret]);
  }

  static rotateSecret(webhookId: string, newSecret: string): void {
    const existing = this.secretKeys.get(webhookId) ?? [];
    this.secretKeys.set(webhookId, [newSecret, ...existing.slice(0, 1)]); // keep 1 prior secret during rotation
  }

  static signPayload(payload: string, secretKey: string, timestamp: number): string {
    const toSign = `${timestamp}.${payload}`;
    return crypto.createHmac('sha256', secretKey).update(toSign).digest('hex');
  }

  static verifySignature(payload: string, webhookId: string, signature: string, timestamp: number, toleranceSeconds = 300): boolean {
    const now = Math.floor(Date.now() / 1000);
    if (Math.abs(now - timestamp) > toleranceSeconds) {
      return false; // Replay attack defense
    }

    const secrets = this.secretKeys.get(webhookId) ?? [];
    for (const secret of secrets) {
      const expected = this.signPayload(payload, secret, timestamp);
      if (crypto.timingSafeEqual(Buffer.from(signature), Buffer.from(expected))) {
        return true;
      }
    }
    return false;
  }

  static enqueueDelivery(params: {
    webhookId: string;
    organizationId: string;
    eventType: string;
    payload: Record<string, any>;
  }): WebhookDeliveryRecord {
    // Sanitize payload: strip any sensitive credentials
    const sanitized = { ...params.payload };
    delete sanitized.password;
    delete sanitized.creditCard;
    delete sanitized.cvv;

    const id = `deliv_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
    const record: WebhookDeliveryRecord = {
      id,
      webhookId: params.webhookId,
      organizationId: params.organizationId,
      eventType: params.eventType,
      payloadJson: JSON.stringify(sanitized),
      attemptNumber: 1,
      maxAttempts: 4,
      status: 'PENDING',
      createdAt: new Date().toISOString(),
    };

    this.deliveryQueue.set(id, record);
    return record;
  }

  /**
   * Simulates delivery attempt with exponential backoff and dead-letter handling.
   */
  static processDeliveryAttempt(deliveryId: string, shouldSimulateFailure = false): WebhookDeliveryRecord {
    const record = this.deliveryQueue.get(deliveryId);
    if (!record) throw new Error('Delivery record not found');

    if (!shouldSimulateFailure) {
      record.status = 'SUCCESS';
      record.deliveredAt = new Date().toISOString();
      return record;
    }

    // Handle failure and calculate exponential backoff (2^attempt seconds)
    if (record.attemptNumber >= record.maxAttempts) {
      record.status = 'DEAD_LETTER';
      record.lastError = 'Exhausted maximum retry budget (4 attempts). Moved to dead-letter queue.';
      return record;
    }

    record.attemptNumber++;
    record.status = 'FAILED';
    const delaySeconds = Math.pow(2, record.attemptNumber);
    const nextRetry = new Date(Date.now() + delaySeconds * 1000);
    record.nextRetryAt = nextRetry.toISOString();
    record.lastError = `Target endpoint returned 503. Retry #${record.attemptNumber} scheduled.`;

    return record;
  }

  static replayDeadLetter(deliveryId: string): WebhookDeliveryRecord {
    const record = this.deliveryQueue.get(deliveryId);
    if (!record) throw new Error('Delivery record not found');

    record.attemptNumber = 1;
    record.status = 'PENDING';
    record.lastError = undefined;
    return this.processDeliveryAttempt(deliveryId, false); // replay successfully
  }

  static reset(): void {
    this.deliveryQueue.clear();
    this.secretKeys.clear();
  }
}
