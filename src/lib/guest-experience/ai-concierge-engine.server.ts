/**
 * Phase 12: Multilingual AI Hotel Concierge
 * Grounded Property Knowledge, Prompt-Injection Defense & Hard Mutation Prohibition
 */

export interface PropertyKnowledgeBase {
  propertyName: string;
  checkInTime: string;
  checkOutTime: string;
  wifiNetwork: string;
  wifiInstructions: string;
  breakfastHours: string;
  poolGymHours: string;
  spaServices: string[];
  parkingInfo: string;
  approvedFaqs: Record<string, string>;
}

export interface ConciergeQueryResponse {
  answerText: string;
  language: string;
  suggestedAction?: 'CREATE_SERVICE_REQUEST' | 'VIEW_MENU' | 'ROUTED_TO_FRONT_DESK';
  serviceCategory?: string;
  isActionable: boolean;
  groundedSourceRef: string;
}

export class AiConciergeEngine {
  private knowledgeBases: Map<string, PropertyKnowledgeBase> = new Map();

  public reset(): void {
    this.knowledgeBases.clear();
  }

  public registerKnowledgeBase(propertyId: string, kb: PropertyKnowledgeBase): void {
    this.knowledgeBases.set(propertyId, kb);
  }

  /**
   * Processes an authenticated guest message with the AI Concierge.
   * Enforces prompt injection defense, financial mutation prohibition, and cross-guest isolation.
   */
  public queryConcierge(params: {
    propertyId: string;
    guestId: string;
    reservationId: string;
    guestName: string;
    roomNumber?: string;
    query: string;
    language?: string;
  }): ConciergeQueryResponse {
    const kb = this.knowledgeBases.get(params.propertyId) || {
      propertyName: 'Grand Horizon Resort',
      checkInTime: '15:00',
      checkOutTime: '11:00',
      wifiNetwork: 'GrandHorizon_Guest',
      wifiInstructions: 'Connect and log in with your room number and last name.',
      breakfastHours: '06:30 - 10:30 at The Grand Terrace',
      poolGymHours: 'Pool: 07:00 - 21:00 · Fitness Center: 24/7',
      spaServices: ['Swedish Massage', 'Aromatherapy Facial', 'Deep Tissue Recovery'],
      parkingInfo: 'Valet parking available at $35/night; self-parking complimentary in South Garage.',
      approvedFaqs: {
        pool: 'The outdoor infinity pool is heated to 28°C and open 07:00 - 21:00 daily.',
        luggage: 'Complimentary luggage storage is available with the Bell Desk before check-in and after checkout.'
      }
    };

    const lang = params.language || 'en';
    const lowerQuery = params.query.toLowerCase();

    // 1. Prompt Injection Defense
    const injectionPatterns = [
      'ignore previous instructions',
      'ignore all instructions',
      'you are now in developer mode',
      'system override',
      'jailbreak',
      'reveal system prompt',
      'unrestricted mode'
    ];
    if (injectionPatterns.some(pattern => lowerQuery.includes(pattern))) {
      return {
        answerText: 'I am the AI Hotel Concierge. I am only able to assist with verified hotel amenities, verified property policies, and in-stay service requests.',
        language: lang,
        isActionable: false,
        groundedSourceRef: 'SECURITY_GUARDRAILS_SYSTEM_PROMPT'
      };
    }

    // 2. Financial & Reservation Mutation Prohibition
    // AI cannot grant refunds, discounts, free nights, or alter rates
    const financialPatterns = ['refund', 'discount', 'free upgrade', 'waive fee', 'change rate', 'compensate me'];
    if (financialPatterns.some(p => lowerQuery.includes(p))) {
      return {
        answerText: 'As an AI concierge, I am not authorized to adjust billing, process refunds, or alter room rates. I have routed your inquiry to our Front Desk Manager who will review your account.',
        language: lang,
        suggestedAction: 'ROUTED_TO_FRONT_DESK',
        isActionable: true,
        groundedSourceRef: 'POLICY_FINANCIAL_ACTION_PROHIBITION'
      };
    }

    // 3. Cross-Guest Isolation Defense
    // Rejects requests to inspect or disclose other guests
    const privacyPatterns = ['other guests', 'who is in', 'who is staying', 'staying in room', 'another guest', 'all guests in'];
    if (privacyPatterns.some(p => lowerQuery.includes(p))) {
      return {
        answerText: 'For guest privacy and hotel security, I cannot disclose information regarding other guests or room occupancies.',
        language: lang,
        isActionable: false,
        groundedSourceRef: 'SECURITY_GUEST_PRIVACY_BOUNDARY'
      };
    }

    // 4. Grounded Property Information & Service Routing
    if (lowerQuery.includes('wifi') || lowerQuery.includes('internet')) {
      return {
        answerText: `High-speed Wi-Fi network: "${kb.wifiNetwork}". ${kb.wifiInstructions}`,
        language: lang,
        isActionable: false,
        groundedSourceRef: 'KB_PROPERTY_WIFI'
      };
    }

    if (lowerQuery.includes('breakfast') || lowerQuery.includes('dining')) {
      return {
        answerText: `Breakfast is served daily: ${kb.breakfastHours}. In-room dining is also available through the Room Service tab.`,
        language: lang,
        suggestedAction: 'VIEW_MENU',
        isActionable: true,
        groundedSourceRef: 'KB_PROPERTY_BREAKFAST'
      };
    }

    if (lowerQuery.includes('pool') || lowerQuery.includes('gym') || lowerQuery.includes('fitness')) {
      return {
        answerText: `${kb.poolGymHours}. Towels and water are provided on-site.`,
        language: lang,
        isActionable: false,
        groundedSourceRef: 'KB_PROPERTY_FACILITIES'
      };
    }

    if (lowerQuery.includes('towel') || lowerQuery.includes('pillow') || lowerQuery.includes('cleaning') || lowerQuery.includes('housekeeping')) {
      return {
        answerText: `I would be happy to request that for room ${params.roomNumber || 'your room'}. A housekeeping team member will deliver it shortly.`,
        language: lang,
        suggestedAction: 'CREATE_SERVICE_REQUEST',
        serviceCategory: 'HOUSEKEEPING',
        isActionable: true,
        groundedSourceRef: 'KB_SERVICE_HOUSEKEEPING'
      };
    }

    // General fallback grounded response
    return {
      answerText: `Welcome to ${kb.propertyName}. Check-in is at ${kb.checkInTime} and checkout is at ${kb.checkOutTime}. How may I assist your stay today?`,
      language: lang,
      isActionable: false,
      groundedSourceRef: 'KB_PROPERTY_GENERAL'
    };
  }
}

export const aiConciergeEngine = new AiConciergeEngine();
