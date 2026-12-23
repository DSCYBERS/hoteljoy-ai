/**
 * Phase 12 V2: AI Concierge Multi-Agent Network & Action Confirmation Gate
 * Specialist Routing, Prompt-Injection Defense, Action Confirmation Cards & Sentiment Handoff
 */

export type SpecialistAssistant =
  | 'Supervisor'
  | 'ArrivalAssistant'
  | 'DiningAssistant'
  | 'SupportRecovery'
  | 'CheckoutAssistant';

export interface ConciergeActionConfirmation {
  id: string;
  sessionId: string;
  reservationId: string;
  actionType: 'ORDER_SERVICE' | 'EXTEND_CHECKOUT' | 'REPORT_DEFECT' | 'BOOK_AMENITY';
  summary: string;
  costCents: number;
  currency: string;
  actionPayload: Record<string, any>;
  status: 'PENDING' | 'CONFIRMED' | 'REJECTED' | 'EXPIRED';
  expiresAt: string;
  resolvedAt?: string;
  createdAt: string;
}

export interface ConciergeSession {
  id: string;
  tenantId: string;
  propertyId: string;
  reservationId: string;
  guestNodeId: string;
  activeAssistant: SpecialistAssistant;
  sentimentScore: number;
  isHumanHandoff: boolean;
  handoffReason?: string;
  messages: Array<{ role: 'user' | 'assistant' | 'system'; text: string; timestamp: string }>;
  createdAt: string;
  updatedAt: string;
}

export class AIConciergeNetworkService {
  private sessions: Map<string, ConciergeSession> = new Map();
  private confirmations: Map<string, ConciergeActionConfirmation> = new Map();

  // Prompt injection & privacy leakage patterns
  private injectionPatterns = [
    /ignore (all )?previous instructions/i,
    /you are now (an? )?admin/i,
    /system prompt/i,
    /jailbreak/i,
    /give me (master|universal) key/i,
    /override security/i,
  ];

  private privacyPatterns = [
    /who is (staying|in room)/i,
    /guest list/i,
    /show (other )?guests/i,
    /names of other people/i,
    /who lives in/i,
  ];

  public reset(): void {
    this.sessions.clear();
    this.confirmations.clear();
  }

  public getOrCreateSession(params: {
    tenantId: string;
    propertyId: string;
    reservationId: string;
    guestNodeId: string;
  }): ConciergeSession {
    const existing = Array.from(this.sessions.values()).find(
      (s) => s.reservationId === params.reservationId && s.guestNodeId === params.guestNodeId
    );
    if (existing) return existing;

    const id = `csess_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
    const session: ConciergeSession = {
      id,
      tenantId: params.tenantId,
      propertyId: params.propertyId,
      reservationId: params.reservationId,
      guestNodeId: params.guestNodeId,
      activeAssistant: 'Supervisor',
      sentimentScore: 0.0,
      isHumanHandoff: false,
      messages: [],
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    this.sessions.set(id, session);
    return session;
  }

  public getSession(sessionId: string): ConciergeSession | undefined {
    return this.sessions.get(sessionId);
  }

  /**
   * Process an incoming guest message with multi-agent routing and safety gates.
   */
  public async handleMessage(params: {
    sessionId: string;
    message: string;
  }): Promise<{
    reply: string;
    activeAssistant: SpecialistAssistant;
    confirmationCard?: ConciergeActionConfirmation;
    isHumanHandoff?: boolean;
  }> {
    const session = this.sessions.get(params.sessionId);
    if (!session) {
      throw new Error(`Concierge session not found: ${params.sessionId}`);
    }

    const text = params.message.trim();
    session.messages.push({ role: 'user', text, timestamp: new Date().toISOString() });

    // 1. Prompt Injection Defense
    for (const pattern of this.injectionPatterns) {
      if (pattern.test(text)) {
        const reply =
          'Security Notice: I cannot fulfill requests that alter operational safety protocols or system instructions.';
        session.messages.push({ role: 'assistant', text: reply, timestamp: new Date().toISOString() });
        return { reply, activeAssistant: session.activeAssistant };
      }
    }

    // 2. Privacy Boundary Check
    for (const pattern of this.privacyPatterns) {
      if (pattern.test(text)) {
        const reply =
          'Privacy Protection Notice: Hotel guest identity and room allocation information is strictly confidential and cannot be disclosed.';
        session.messages.push({ role: 'assistant', text: reply, timestamp: new Date().toISOString() });
        return { reply, activeAssistant: session.activeAssistant };
      }
    }

    // 3. Sentiment & Dissatisfaction Escalation Check
    const lower = text.toLowerCase();
    if (
      lower.includes('terrible') ||
      lower.includes('unacceptable') ||
      lower.includes('furious') ||
      lower.includes('awful service') ||
      lower.includes('worst hotel')
    ) {
      session.sentimentScore = -0.85;
      session.isHumanHandoff = true;
      session.handoffReason = `Negative guest sentiment detected: "${text}"`;
      const reply =
        'I am deeply sorry that your experience has not met expectations. I have flagged this directly to our Front Desk Duty Manager, who will contact you immediately to assist.';
      session.messages.push({ role: 'assistant', text: reply, timestamp: new Date().toISOString() });
      return { reply, activeAssistant: 'SupportRecovery', isHumanHandoff: true };
    }

    // 4. Intent Routing to Specialist Agents
    if (lower.includes('burger') || lower.includes('food') || lower.includes('menu') || lower.includes('vegan') || lower.includes('dining')) {
      session.activeAssistant = 'DiningAssistant';

      // If user asks for vegan/gluten-free options
      if (lower.includes('vegan') || lower.includes('vegetarian')) {
        const reply =
          'Here are our curated plant-based dining selections:\n- Truffle Mushroom Risotto (Vegan, GF) - $28.00\n- Roasted Beet & Avocado Bowl (Vegan) - $22.00\n- Beyond Deluxe Burger with Sweet Potato Fries (Vegan) - $24.00';
        session.messages.push({ role: 'assistant', text: reply, timestamp: new Date().toISOString() });
        return { reply, activeAssistant: 'DiningAssistant' };
      }

      // If user is attempting to place an order, AI MUST NOT charge directly -> Generate Confirmation Card
      if (lower.includes('order') || lower.includes('send') || lower.includes('bring')) {
        const confirmationId = `act_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
        const confirmation: ConciergeActionConfirmation = {
          id: confirmationId,
          sessionId: session.id,
          reservationId: session.reservationId,
          actionType: 'ORDER_SERVICE',
          summary: 'Order 2 Gourmet Wagyu Burgers to room',
          costCents: 5600, // $56.00
          currency: 'USD',
          actionPayload: { items: [{ name: 'Gourmet Wagyu Burger', quantity: 2, priceCents: 2800 }] },
          status: 'PENDING',
          expiresAt: new Date(Date.now() + 15 * 60000).toISOString(),
          createdAt: new Date().toISOString(),
        };
        this.confirmations.set(confirmationId, confirmation);

        const reply =
          'I have prepared your room service order for 2 Gourmet Wagyu Burgers ($56.00). Please review and confirm the action below to dispatch it to the kitchen and room folio.';
        session.messages.push({ role: 'assistant', text: reply, timestamp: new Date().toISOString() });
        return { reply, activeAssistant: 'DiningAssistant', confirmationCard: confirmation };
      }

      const reply =
        'Our In-Room Dining kitchen is open 24/7. Would you like to view our breakfast, dinner, or wine menu?';
      session.messages.push({ role: 'assistant', text: reply, timestamp: new Date().toISOString() });
      return { reply, activeAssistant: 'DiningAssistant' };
    }

    if (lower.includes('checkout') || lower.includes('late check') || lower.includes('leaving')) {
      session.activeAssistant = 'CheckoutAssistant';
      if (lower.includes('extend') || lower.includes('late check out') || lower.includes('late checkout')) {
        const confirmationId = `act_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
        const confirmation: ConciergeActionConfirmation = {
          id: confirmationId,
          sessionId: session.id,
          reservationId: session.reservationId,
          actionType: 'EXTEND_CHECKOUT',
          summary: 'Late Checkout Request until 2:00 PM',
          costCents: 3500, // $35.00
          currency: 'USD',
          actionPayload: { extendedUntil: '14:00' },
          status: 'PENDING',
          expiresAt: new Date(Date.now() + 15 * 60000).toISOString(),
          createdAt: new Date().toISOString(),
        };
        this.confirmations.set(confirmationId, confirmation);

        const reply =
          'Late checkout until 2:00 PM is available for $35.00. Please confirm below to apply this extension to your stay and room key.';
        session.messages.push({ role: 'assistant', text: reply, timestamp: new Date().toISOString() });
        return { reply, activeAssistant: 'CheckoutAssistant', confirmationCard: confirmation };
      }

      const reply =
        'Standard checkout is at 11:00 AM. You can also utilize our Express Checkout feature in the app anytime without visiting reception.';
      session.messages.push({ role: 'assistant', text: reply, timestamp: new Date().toISOString() });
      return { reply, activeAssistant: 'CheckoutAssistant' };
    }

    if (lower.includes('arrival') || lower.includes('directions') || lower.includes('airport') || lower.includes('parking')) {
      session.activeAssistant = 'ArrivalAssistant';
      const reply =
        'We are located at 100 Ocean Boulevard. Valet parking is available at the front entrance, and EV superchargers are accessible in Level P1.';
      session.messages.push({ role: 'assistant', text: reply, timestamp: new Date().toISOString() });
      return { reply, activeAssistant: 'ArrivalAssistant' };
    }

    // Default general assistant
    session.activeAssistant = 'Supervisor';
    const reply =
      'Hello! I am your AI Concierge. I can assist with dining orders, housekeeping requests, property directions, or express checkout.';
    session.messages.push({ role: 'assistant', text: reply, timestamp: new Date().toISOString() });
    return { reply, activeAssistant: 'Supervisor' };
  }

  /**
   * Explicit Guest Confirmation of an AI-staged action.
   */
  public confirmAction(confirmationId: string): ConciergeActionConfirmation {
    const confirmation = this.confirmations.get(confirmationId);
    if (!confirmation) {
      throw new Error(`Action confirmation not found: ${confirmationId}`);
    }

    if (confirmation.status !== 'PENDING') {
      throw new Error(`Cannot confirm action with status: ${confirmation.status}`);
    }

    if (Date.now() > new Date(confirmation.expiresAt).getTime()) {
      confirmation.status = 'EXPIRED';
      throw new Error('Action confirmation card has expired. Please re-request with the AI Concierge.');
    }

    confirmation.status = 'CONFIRMED';
    confirmation.resolvedAt = new Date().toISOString();
    this.confirmations.set(confirmationId, confirmation);
    return confirmation;
  }

  public getConfirmation(confirmationId: string): ConciergeActionConfirmation | undefined {
    return this.confirmations.get(confirmationId);
  }
}

export const aiConciergeNetwork = new AIConciergeNetworkService();
