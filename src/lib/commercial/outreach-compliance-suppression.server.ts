/**
 * Phase 17: Outreach Compliance & Global Suppression Engine
 * Evaluates CAN-SPAM (US), ICO PECR (UK), and TRAI (India) marketing regulations.
 * Maintains centralized suppression registry with SHA-256 hashing.
 */

import crypto from 'node:crypto';

export type OutreachDecision =
  | 'PERMITTED'
  | 'PERMITTED_WITH_CONDITIONS'
  | 'CONSENT_REQUIRED'
  | 'BLOCKED'
  | 'LEGAL_REVIEW_REQUIRED'
  | 'UNKNOWN';

export interface SuppressionEntry {
  hashedIdentifier: string; // SHA-256
  channel: 'EMAIL' | 'SMS' | 'PHONE' | 'ALL';
  reason: 'UNSUBSCRIBED' | 'DND_ACTIVE' | 'MARKETING_OBJECTION' | 'BOUNCE_HARD' | 'LEGAL_DELETION';
  suppressedAt: string;
}

export interface OutreachEvaluationRequest {
  recipientEmail?: string;
  recipientPhone?: string;
  jurisdiction: string; // 'US' | 'GB' | 'IN' | 'EU' | string
  subscriberType: 'CORPORATE' | 'INDIVIDUAL_SOLE_TRADER' | 'UNKNOWN';
  channel: 'EMAIL' | 'SMS' | 'PHONE';
  hasExplicitOptInConsent: boolean;
  templateHasPostalAddress: boolean;
  templateHasOptOutLink: boolean;
  senderIdRegistered?: boolean; // Required for TRAI in India
}

export class OutreachComplianceEngine {
  private suppressions = new Map<string, SuppressionEntry>(); // hashedKey -> entry
  private recentDispatches = new Map<string, number>(); // senderId -> count in window

  public hashIdentifier(raw: string): string {
    return crypto.createHash('sha256').update(raw.trim().toLowerCase()).digest('hex');
  }

  public addSuppression(identifier: string, channel: 'EMAIL' | 'SMS' | 'PHONE' | 'ALL', reason: SuppressionEntry['reason']): void {
    const hash = this.hashIdentifier(identifier);
    this.suppressions.set(`${hash}:${channel}`, {
      hashedIdentifier: hash,
      channel,
      reason,
      suppressedAt: new Date().toISOString(),
    });
  }

  public isSuppressed(identifier: string, channel: 'EMAIL' | 'SMS' | 'PHONE'): boolean {
    const hash = this.hashIdentifier(identifier);
    return this.suppressions.has(`${hash}:${channel}`) || this.suppressions.has(`${hash}:ALL`);
  }

  public evaluateOutreachEligibility(req: OutreachEvaluationRequest): {
    decision: OutreachDecision;
    reason: string;
    requiredDisclosures?: string[];
  } {
    // 1. Check suppression first
    if (req.recipientEmail && this.isSuppressed(req.recipientEmail, 'EMAIL')) {
      return {
        decision: 'BLOCKED',
        reason: 'Recipient email is listed in the global marketing suppression registry (Unsubscribed/Objection).',
      };
    }
    if (req.recipientPhone && this.isSuppressed(req.recipientPhone, req.channel === 'SMS' ? 'SMS' : 'PHONE')) {
      return {
        decision: 'BLOCKED',
        reason: 'Recipient phone number is suppressed or registered on Do-Not-Call list.',
      };
    }

    // 2. Jurisdiction Evaluation
    const jurisdiction = req.jurisdiction.toUpperCase();

    // United States (CAN-SPAM)
    if (jurisdiction === 'US') {
      if (req.channel === 'EMAIL') {
        if (!req.templateHasPostalAddress || !req.templateHasOptOutLink) {
          return {
            decision: 'BLOCKED',
            reason: 'US CAN-SPAM Act requires a verified physical postal address and a clear, functional opt-out mechanism in the template.',
            requiredDisclosures: ['PHYSICAL_POSTAL_ADDRESS', 'CLEAR_OPT_OUT_LINK'],
          };
        }
        return {
          decision: 'PERMITTED_WITH_CONDITIONS',
          reason: 'Permitted under CAN-SPAM provided opt-out and physical postal address are present.',
          requiredDisclosures: ['PHYSICAL_POSTAL_ADDRESS', 'OPT_OUT_MECHANISM'],
        };
      }
    }

    // United Kingdom (ICO PECR)
    if (jurisdiction === 'GB' || jurisdiction === 'UK') {
      if (req.channel === 'EMAIL') {
        if (req.subscriberType === 'INDIVIDUAL_SOLE_TRADER') {
          if (!req.hasExplicitOptInConsent) {
            return {
              decision: 'CONSENT_REQUIRED',
              reason: 'UK ICO guidance treats sole traders and individual partnerships like individual consumers; prior opt-in consent is strictly required.',
            };
          }
          return { decision: 'PERMITTED', reason: 'Permitted based on verified explicit opt-in consent.' };
        } else if (req.subscriberType === 'CORPORATE') {
          if (!req.templateHasOptOutLink) {
            return {
              decision: 'BLOCKED',
              reason: 'UK corporate B2B marketing requires an effective opt-out mechanism.',
            };
          }
          return {
            decision: 'PERMITTED',
            reason: 'Permitted for UK corporate subscribers (Ltd/PLC) under PECR Regulation 22, with required opt-out.',
          };
        }
      }
    }

    // India (TRAI Telecom Commercial Communications Customer Preference Regulations)
    if (jurisdiction === 'IN') {
      if (req.channel === 'SMS' || req.channel === 'PHONE') {
        if (!req.senderIdRegistered) {
          return {
            decision: 'BLOCKED',
            reason: 'TRAI regulations require a pre-registered Principal Entity and approved Telemarketer Sender Header for commercial communication in India.',
          };
        }
        return {
          decision: 'PERMITTED_WITH_CONDITIONS',
          reason: 'Permitted subject to TRAI scrubbing against National Customer Preference Register (NCPR).',
        };
      }
    }

    // Fallback safe default for unknown jurisdiction
    if (jurisdiction === 'UNKNOWN' || !jurisdiction) {
      return {
        decision: 'BLOCKED',
        reason: 'Unknown recipient jurisdiction. Automated commercial outreach is prohibited until jurisdiction and subscriber type are verified.',
      };
    }

    return {
      decision: 'PERMITTED_WITH_CONDITIONS',
      reason: 'General international commercial communication permitted with required identification and opt-out.',
      requiredDisclosures: ['SENDER_IDENTITY', 'OPT_OUT_LINK'],
    };
  }

  /**
   * Rate limiting guardrail to prevent rogue batch spamming
   */
  public checkDispatchRateLimit(senderId: string, maxPerMinute = 20): boolean {
    const current = this.recentDispatches.get(senderId) ?? 0;
    if (current >= maxPerMinute) {
      return false; // Throttled / Blocked
    }
    this.recentDispatches.set(senderId, current + 1);
    return true;
  }

  public clear(): void {
    this.suppressions.clear();
    this.recentDispatches.clear();
  }
}

export const outreachComplianceEngine = new OutreachComplianceEngine();
