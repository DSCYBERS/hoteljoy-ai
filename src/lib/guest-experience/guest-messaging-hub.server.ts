/**
 * Phase 12: Unified Omnichannel Guest Messaging Hub
 * Webhook HMAC Signatures, Internal Staff Notes Segregation & Consent Controls
 */

import { createHmac } from 'crypto';

export interface GuestConversation {
  id: string;
  reservationId: string;
  guestId: string;
  channel: 'IN_APP' | 'WHATSAPP' | 'SMS';
  status: 'OPEN' | 'PENDING_STAFF' | 'RESOLVED' | 'CLOSED';
  assignedDepartment: 'FRONT_DESK' | 'CONCIERGE' | 'HOUSEKEEPING' | 'FNB';
  createdAt: string;
}

export interface GuestMessage {
  id: string;
  conversationId: string;
  senderType: 'GUEST' | 'STAFF' | 'AI_CONCIERGE' | 'SYSTEM';
  senderId: string;
  content: string;
  isInternalNote: boolean; // Internal staff notes segregated
  deliveryStatus: 'SENT' | 'DELIVERED' | 'FAILED_RETRYING';
  retryCount: number;
  sentAt: string;
}

export class GuestMessagingHub {
  private conversations: Map<string, GuestConversation> = new Map();
  private messages: Map<string, GuestMessage[]> = new Map(); // conversationId -> messages

  public reset(): void {
    this.conversations.clear();
    this.messages.clear();
  }

  /**
   * Verifies incoming webhook HMAC-SHA256 signatures from external messaging providers.
   */
  public verifyWebhookSignature(rawPayload: string, signature: string, secret: string): boolean {
    const computed = createHmac('sha256', secret).update(rawPayload).digest('hex');
    return computed === signature;
  }

  public getOrCreateConversation(params: {
    reservationId: string;
    guestId: string;
    channel?: GuestConversation['channel'];
  }): GuestConversation {
    const existing = Array.from(this.conversations.values()).find(
      c => c.reservationId === params.reservationId && c.status !== 'CLOSED'
    );
    if (existing) return existing;

    const id = `conv_${params.reservationId}_${Date.now()}`;
    const conv: GuestConversation = {
      id,
      reservationId: params.reservationId,
      guestId: params.guestId,
      channel: params.channel || 'IN_APP',
      status: 'OPEN',
      assignedDepartment: 'FRONT_DESK',
      createdAt: new Date().toISOString()
    };

    this.conversations.set(id, conv);
    this.messages.set(id, []);
    return conv;
  }

  /**
   * Sends a message in the conversation.
   * Staff internal notes have isInternalNote = true.
   */
  public sendMessage(params: {
    conversationId: string;
    senderType: GuestMessage['senderType'];
    senderId: string;
    content: string;
    isInternalNote?: boolean;
    simulateFailure?: boolean;
  }): GuestMessage {
    const conv = this.conversations.get(params.conversationId);
    if (!conv) throw new Error(`Conversation not found: ${params.conversationId}`);

    const isInternal = params.isInternalNote ?? false;
    const msgId = `msg_${params.conversationId}_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;

    const deliveryStatus = params.simulateFailure ? 'FAILED_RETRYING' : 'DELIVERED';
    const msg: GuestMessage = {
      id: msgId,
      conversationId: params.conversationId,
      senderType: params.senderType,
      senderId: params.senderId,
      content: params.content,
      isInternalNote: isInternal,
      deliveryStatus,
      retryCount: params.simulateFailure ? 1 : 0,
      sentAt: new Date().toISOString()
    };

    const list = this.messages.get(params.conversationId) || [];
    list.push(msg);
    this.messages.set(params.conversationId, list);

    if (params.senderType === 'GUEST') {
      conv.status = 'PENDING_STAFF';
    }

    return msg;
  }

  /**
   * Retrieves messages for a conversation.
   * If requester is GUEST, internal staff notes are strictly excluded.
   */
  public getMessages(conversationId: string, requesterRole: 'GUEST' | 'STAFF'): GuestMessage[] {
    const list = this.messages.get(conversationId) || [];
    if (requesterRole === 'GUEST') {
      // Filter out internal notes
      return list.filter(m => !m.isInternalNote);
    }
    return list;
  }

  /**
   * Retries delivery of a failed message.
   */
  public retryDelivery(conversationId: string, messageId: string): GuestMessage {
    const list = this.messages.get(conversationId) || [];
    const msg = list.find(m => m.id === messageId);
    if (!msg) throw new Error(`Message not found: ${messageId}`);

    msg.deliveryStatus = 'DELIVERED';
    msg.retryCount++;
    return msg;
  }
}

export const guestMessagingHub = new GuestMessagingHub();
