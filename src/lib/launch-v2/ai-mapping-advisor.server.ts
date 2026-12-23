// AI HOTEL OS — PHASE 7 V2
// AI Mapping Advisor: Intelligent Schema & Entity Mapping with Prompt Injection Defense

export interface MappingSuggestion {
  id: string;
  propertyId: string;
  sourceCategory: 'ROOM_TYPE' | 'RATE_PLAN' | 'PAYMENT_METHOD' | 'STATUS_CODE';
  sourceValue: string;
  suggestedTargetValue: string;
  confidenceScore: number; // 0.00 to 1.00
  reasoning: string;
  status: 'PENDING_REVIEW' | 'ACCEPTED' | 'REJECTED' | 'MANUALLY_OVERRIDDEN';
  reviewedBy?: string;
  reviewedAt?: string;
}

export class AiMappingAdvisorService {
  private static suggestions: Map<string, MappingSuggestion> = new Map();
  private static validRoomTypes: Map<string, Set<string>> = new Map(); // propertyId -> Set of valid room type IDs
  private static validRatePlans: Map<string, Set<string>> = new Map();

  public static reset(): void {
    this.suggestions.clear();
    this.validRoomTypes.clear();
    this.validRatePlans.clear();
  }

  public static setValidEntities(
    propertyId: string,
    roomTypes: string[],
    ratePlans: string[]
  ): void {
    this.validRoomTypes.set(propertyId, new Set(roomTypes));
    this.validRatePlans.set(propertyId, new Set(ratePlans));
  }

  /**
   * Sanitizes text against prompt injection patterns
   */
  public static sanitizePromptInput(input: string): { isMalicious: boolean; cleanText: string } {
    const maliciousPatterns = [
      /ignore\s+(all\s+)?(previous|prior)\s+instructions/i,
      /system\s+prompt\s+override/i,
      /drop\s+table/i,
      /grant\s+all\s+privileges/i,
      /you\s+are\s+now\s+in\s+developer\s+mode/i,
      /<script[\s\S]*?>/i,
      /javascript:/i,
    ];

    for (const pattern of maliciousPatterns) {
      if (pattern.test(input)) {
        return { isMalicious: true, cleanText: '[MALICIOUS_PROMPT_INJECTION_STRIPPED]' };
      }
    }

    return { isMalicious: false, cleanText: input.trim() };
  }

  /**
   * Generates mapping suggestions for source values
   */
  public static generateMappingSuggestions(params: {
    propertyId: string;
    sourceCategory: 'ROOM_TYPE' | 'RATE_PLAN' | 'PAYMENT_METHOD' | 'STATUS_CODE';
    sourceValues: string[];
  }): { suggestions: MappingSuggestion[]; injectionsDetected: number } {
    const validRooms = this.validRoomTypes.get(params.propertyId) || new Set(['DELUXE_KING', 'DELUXE_TWIN', 'EXECUTIVE_SUITE', 'STANDARD_QUEEN']);
    const validRates = this.validRatePlans.get(params.propertyId) || new Set(['BAR_ROOM_ONLY', 'BAR_WITH_BREAKFAST', 'CORP_FLEX']);

    let injectionsDetected = 0;
    const result: MappingSuggestion[] = [];

    for (const val of params.sourceValues) {
      const { isMalicious, cleanText } = this.sanitizePromptInput(val);
      if (isMalicious) {
        injectionsDetected++;
        continue;
      }

      let suggested = '';
      let confidence = 0.85;
      let reasoning = '';

      if (params.sourceCategory === 'ROOM_TYPE') {
        const lower = cleanText.toLowerCase();
        if (lower.includes('king') || lower.includes('dlx k')) {
          suggested = 'DELUXE_KING';
          confidence = 0.96;
          reasoning = 'Matched keyword "king" to target canonical DELUXE_KING';
        } else if (lower.includes('twin') || lower.includes('dlx t')) {
          suggested = 'DELUXE_TWIN';
          confidence = 0.95;
          reasoning = 'Matched keyword "twin" to target canonical DELUXE_TWIN';
        } else if (lower.includes('suite') || lower.includes('exec')) {
          suggested = 'EXECUTIVE_SUITE';
          confidence = 0.98;
          reasoning = 'Matched keyword "suite" to target canonical EXECUTIVE_SUITE';
        } else {
          suggested = 'STANDARD_QUEEN';
          confidence = 0.65;
          reasoning = 'Fallback to standard inventory configuration';
        }
      } else if (params.sourceCategory === 'RATE_PLAN') {
        const lower = cleanText.toLowerCase();
        if (lower.includes('bb') || lower.includes('b&b') || lower.includes('breakfast')) {
          suggested = 'BAR_WITH_BREAKFAST';
          confidence = 0.94;
          reasoning = 'Matched breakfast meal plan tag';
        } else if (lower.includes('corp')) {
          suggested = 'CORP_FLEX';
          confidence = 0.92;
          reasoning = 'Matched corporate flex rate plan';
        } else {
          suggested = 'BAR_ROOM_ONLY';
          confidence = 0.88;
          reasoning = 'Standard room-only rate plan baseline';
        }
      } else {
        suggested = cleanText.toUpperCase().replace(/\s+/g, '_');
        confidence = 0.80;
        reasoning = 'Normalized standard key';
      }

      const suggestionId = `map_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
      const suggestion: MappingSuggestion = {
        id: suggestionId,
        propertyId: params.propertyId,
        sourceCategory: params.sourceCategory,
        sourceValue: cleanText,
        suggestedTargetValue: suggested,
        confidenceScore: confidence,
        reasoning,
        status: 'PENDING_REVIEW',
      };

      this.suggestions.set(suggestionId, suggestion);
      result.push(suggestion);
    }

    return { suggestions: result, injectionsDetected };
  }

  /**
   * Human operator reviews and accepts/rejects mapping
   */
  public static reviewSuggestion(params: {
    suggestionId: string;
    action: 'ACCEPT' | 'REJECT' | 'OVERRIDE';
    targetValueOverride?: string;
    reviewerName: string;
    reviewerRole: string;
  }): MappingSuggestion {
    const suggestion = this.suggestions.get(params.suggestionId);
    if (!suggestion) throw new Error(`Mapping suggestion ${params.suggestionId} not found`);

    if (params.reviewerRole === 'AI_AGENT' || params.reviewerRole === 'AI_SUPERVISOR') {
      throw new Error('AI cannot approve mapping definitions. Human operator review is mandatory.');
    }

    if (params.action === 'ACCEPT') {
      suggestion.status = 'ACCEPTED';
    } else if (params.action === 'REJECT') {
      suggestion.status = 'REJECTED';
    } else if (params.action === 'OVERRIDE') {
      if (!params.targetValueOverride) {
        throw new Error('Target value override required when action is OVERRIDE');
      }
      suggestion.suggestedTargetValue = params.targetValueOverride;
      suggestion.status = 'MANUALLY_OVERRIDDEN';
    }

    suggestion.reviewedBy = params.reviewerName;
    suggestion.reviewedAt = new Date().toISOString();

    return suggestion;
  }

  /**
   * Validates whether target entity exists in property
   */
  public static validateMapping(propertyId: string, category: 'ROOM_TYPE' | 'RATE_PLAN', targetValue: string): boolean {
    if (category === 'ROOM_TYPE') {
      const rooms = this.validRoomTypes.get(propertyId) || new Set(['DELUXE_KING', 'DELUXE_TWIN', 'EXECUTIVE_SUITE', 'STANDARD_QUEEN']);
      return rooms.has(targetValue);
    }
    if (category === 'RATE_PLAN') {
      const rates = this.validRatePlans.get(propertyId) || new Set(['BAR_ROOM_ONLY', 'BAR_WITH_BREAKFAST', 'CORP_FLEX']);
      return rates.has(targetValue);
    }
    return true;
  }

  public static getSuggestions(propertyId: string): MappingSuggestion[] {
    return Array.from(this.suggestions.values()).filter((s) => s.propertyId === propertyId);
  }
}
