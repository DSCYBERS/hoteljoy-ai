/**
 * Phase 12 V2: Omnichannel Messaging & WhatsApp Compliance Engine
 * 9-State Delivery Lifecycle, 24-Hour WhatsApp Service Window & Internal Notes Segregation
 */

export type OmnichannelDeliveryState =
  | 'DRAFT'
  | 'QUEUED'
  | 'PROVIDER_SUBMITTING'
  | 'PROVIDER_ACCEPTED'
  | 'SENT'
  | 'DELIVERED'
  | 'READ_WHERE_SUPPORTED'
  | 'FAILED'
  | 'CANCELLED';

export type MessagingChannel = 'WHATSAPP' | 'SMS' | 'IN_APP' | 'EMAIL';

export interface OmnichannelMessageV2 {
  id: string;
  tenantId: string;
  propertyId: string;
  reservationId: string;
  guestNodeId?: string;
  channel: MessagingChannel;
  direction: 'INBOUND' | 'OUTBOUND';
  body: string;
  templateId?: string;
  templateParams?: Record<string, string>;
  isWithin24hWindow: boolean;
  deliveryState: OmnichannelDeliveryState;
  failureReason?: string;
  fallbackDispatchedId?: string;
  isInternalStaffNote: boolean;
  sentAt?: string;
  deliveredAt?: string;
  readAt?: string;
  createdAt: string;
}

export class OmnichannelRouterV2Service {
  private messages: Map<string, OmnichannelMessageV2> = new Map();
  private lastInboundTimestamps: Map<string, number> = new Map(); // reservationId -> timestamp ms

  public reset(): void {
    this.messages.clear();
    this.lastInboundTimestamps.clear();
  }

  /**
   * Records an inbound message from a guest (resets the 24-hour service window).
   */
  public recordInboundMessage(params: {
    tenantId: string;
    propertyId: string;
    reservationId: string;
    guestNodeId?: string;
    channel: MessagingChannel;
    body: string;
  }): OmnichannelMessageV2 {
    const id = `msg_in_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
    const now = Date.now();
    this.lastInboundTimestamps.set(params.reservationId, now);

    const message: OmnichannelMessageV2 = {
      id,
      tenantId: params.tenantId,
      propertyId: params.propertyId,
      reservationId: params.reservationId,
      guestNodeId: params.guestNodeId,
      channel: params.channel,
      direction: 'INBOUND',
      body: params.body,
      isWithin24hWindow: true,
      deliveryState: 'DELIVERED',
      isInternalStaffNote: false,
      deliveredAt: new Date(now).toISOString(),
      readAt: new Date(now).toISOString(),
      createdAt: new Date(now).toISOString(),
    };

    this.messages.set(id, message);
    return message;
  }

  /**
   * Dispatches an outbound message adhering to the WhatsApp 24-hour window policy.
   */
  public dispatchOutboundMessage(params: {
    tenantId: string;
    propertyId: string;
    reservationId: string;
    guestNodeId?: string;
    channel: MessagingChannel;
    body: string;
    templateId?: string;
    templateParams?: Record<string, string>;
    isInternalStaffNote?: boolean;
    simulateCarrierFail?: boolean;
  }): OmnichannelMessageV2 {
    const id = `msg_out_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
    const now = Date.now();

    // Internal staff notes bypass carrier checks
    if (params.isInternalStaffNote) {
      const staffNote: OmnichannelMessageV2 = {
        id,
        tenantId: params.tenantId,
        propertyId: params.propertyId,
        reservationId: params.reservationId,
        guestNodeId: params.guestNodeId,
        channel: 'IN_APP',
        direction: 'OUTBOUND',
        body: params.body,
        isWithin24hWindow: true,
        deliveryState: 'DELIVERED',
        isInternalStaffNote: true,
        createdAt: new Date(now).toISOString(),
      };
      this.messages.set(id, staffNote);
      return staffNote;
    }

    // Check 24-hour window compliance for WhatsApp
    const lastInbound = this.lastInboundTimestamps.get(params.reservationId) || 0;
    const isWithin24h = now - lastInbound <= 24 * 3600 * 1000;

    if (params.channel === 'WHATSAPP' && !isWithin24h && !params.templateId) {
      throw new Error(
        'WhatsApp Policy Violation: Freeform outbound messaging outside the 24-hour customer service window requires an approved Template ID.'
      );
    }

    if (params.simulateCarrierFail) {
      // Simulate carrier failure and trigger failover to SMS
      const failedMsg: OmnichannelMessageV2 = {
        id,
        tenantId: params.tenantId,
        propertyId: params.propertyId,
        reservationId: params.reservationId,
        guestNodeId: params.guestNodeId,
        channel: params.channel,
        direction: 'OUTBOUND',
        body: params.body,
        templateId: params.templateId,
        templateParams: params.templateParams,
        isWithin24hWindow: isWithin24h,
        deliveryState: 'FAILED',
        failureReason: 'Carrier API network bounce / delivery unreachable',
        isInternalStaffNote: false,
        createdAt: new Date(now).toISOString(),
      };

      // Cascade failover to SMS
      const fallbackId = `msg_sms_failover_${Date.now()}`;
      const fallbackMsg: OmnichannelMessageV2 = {
        id: fallbackId,
        tenantId: params.tenantId,
        propertyId: params.propertyId,
        reservationId: params.reservationId,
        guestNodeId: params.guestNodeId,
        channel: 'SMS',
        direction: 'OUTBOUND',
        body: `[SMS Failover] ${params.body}`,
        isWithin24hWindow: true,
        deliveryState: 'SENT',
        sentAt: new Date(now).toISOString(),
        isInternalStaffNote: false,
        createdAt: new Date(now).toISOString(),
      };

      failedMsg.fallbackDispatchedId = fallbackId;
      this.messages.set(id, failedMsg);
      this.messages.set(fallbackId, fallbackMsg);
      return failedMsg;
    }

    const message: OmnichannelMessageV2 = {
      id,
      tenantId: params.tenantId,
      propertyId: params.propertyId,
      reservationId: params.reservationId,
      guestNodeId: params.guestNodeId,
      channel: params.channel,
      direction: 'OUTBOUND',
      body: params.body,
      templateId: params.templateId,
      templateParams: params.templateParams,
      isWithin24hWindow: isWithin24h,
      deliveryState: 'SENT',
      sentAt: new Date(now).toISOString(),
      deliveredAt: new Date(now + 200).toISOString(),
      readAt: params.channel === 'WHATSAPP' || params.channel === 'IN_APP' ? new Date(now + 500).toISOString() : undefined,
      isInternalStaffNote: false,
      createdAt: new Date(now).toISOString(),
    };

    if (message.readAt) {
      message.deliveryState = 'READ_WHERE_SUPPORTED';
    } else {
      message.deliveryState = 'DELIVERED';
    }

    this.messages.set(id, message);
    return message;
  }

  public getMessage(messageId: string): OmnichannelMessageV2 | undefined {
    return this.messages.get(messageId);
  }

  /**
   * Retrieves messages visible to the guest (strictly filtering out internal staff notes).
   */
  public listGuestVisibleMessages(reservationId: string): OmnichannelMessageV2[] {
    return Array.from(this.messages.values()).filter(
      (m) => m.reservationId === reservationId && !m.isInternalStaffNote
    );
  }

  /**
   * Retrieves all messages for staff command center (including internal notes).
   */
  public listStaffMessages(reservationId: string): OmnichannelMessageV2[] {
    return Array.from(this.messages.values()).filter((m) => m.reservationId === reservationId);
  }
}

export const omnichannelRouterV2 = new OmnichannelRouterV2Service();
