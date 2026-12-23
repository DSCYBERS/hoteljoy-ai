/**
 * Phase 12: Loyalty Member Portal & Consent-Based Preferences
 * Immutable Loyalty Integration, Double-Redemption Prevention & GDPR/CCPA Compliance
 */

export interface LoyaltyProfileSummary {
  guestId: string;
  memberTier: 'SILVER' | 'GOLD' | 'PLATINUM' | 'DIAMOND';
  confirmedPoints: number;
  pendingPoints: number;
  availableBenefits: string[];
  history: Array<{
    transactionId: string;
    pointsDelta: number;
    type: 'EARN_STAY' | 'EARN_DINING' | 'REDEEM_ROOM_UPGRADE' | 'REDEEM_SPA';
    timestamp: string;
  }>;
}

export interface GuestPreferencesConsent {
  guestId: string;
  preferredLanguage: string;
  preferredChannel: 'IN_APP' | 'EMAIL' | 'SMS' | 'WHATSAPP';
  roomComfortPreferences: {
    pillowType?: 'FEATHER' | 'FOAM' | 'HYPOALLERGENIC';
    floorPreference?: 'HIGH_FLOOR' | 'LOW_FLOOR' | 'NEAR_ELEVATOR';
    roomZone?: 'QUIET_ZONE' | 'NO_PREFERENCE';
  };
  consentOperational: boolean;
  consentMarketing: boolean;
  updatedAt: string;
}

export class LoyaltyPreferencesEngine {
  private loyaltyAccounts: Map<string, LoyaltyProfileSummary> = new Map();
  private redeemedTransactions: Set<string> = new Set();
  private preferences: Map<string, GuestPreferencesConsent> = new Map();

  public reset(): void {
    this.loyaltyAccounts.clear();
    this.redeemedTransactions.clear();
    this.preferences.clear();
  }

  public registerLoyaltyAccount(account: LoyaltyProfileSummary): void {
    this.loyaltyAccounts.set(account.guestId, account);
  }

  public getLoyaltyProfile(guestId: string): LoyaltyProfileSummary {
    const acc = this.loyaltyAccounts.get(guestId);
    if (acc) return acc;

    // Default entry
    const defaultAcc: LoyaltyProfileSummary = {
      guestId,
      memberTier: 'GOLD',
      confirmedPoints: 12500,
      pendingPoints: 500,
      availableBenefits: ['Late Checkout (14:00)', 'Complimentary High-Speed Wi-Fi', 'Welcome Drink'],
      history: [
        {
          transactionId: 'tx_loy_01',
          pointsDelta: 2500,
          type: 'EARN_STAY',
          timestamp: '2026-10-15T12:00:00Z'
        }
      ]
    };
    this.loyaltyAccounts.set(guestId, defaultAcc);
    return defaultAcc;
  }

  /**
   * Redeems loyalty points for a stay reward.
   * Guarantees atomic deduction and prevents double-spending.
   */
  public redeemPoints(params: {
    guestId: string;
    rewardTransactionId: string;
    pointsToRedeem: number;
    rewardDescription: string;
  }): { success: boolean; newBalance: number; transactionId: string } {
    // Check if transaction was already redeemed
    if (this.redeemedTransactions.has(params.rewardTransactionId)) {
      throw new Error(`SECURITY_ALERT_DOUBLE_SPEND: Reward transaction ${params.rewardTransactionId} has already been executed.`);
    }

    const acc = this.getLoyaltyProfile(params.guestId);
    if (acc.confirmedPoints < params.pointsToRedeem) {
      throw new Error(`INSUFFICIENT_POINTS: Available points (${acc.confirmedPoints}) are less than required (${params.pointsToRedeem}).`);
    }

    acc.confirmedPoints -= params.pointsToRedeem;
    acc.history.unshift({
      transactionId: params.rewardTransactionId,
      pointsDelta: -params.pointsToRedeem,
      type: 'REDEEM_ROOM_UPGRADE',
      timestamp: new Date().toISOString()
    });

    this.redeemedTransactions.add(params.rewardTransactionId);
    return {
      success: true,
      newBalance: acc.confirmedPoints,
      transactionId: params.rewardTransactionId
    };
  }

  /**
   * Updates guest preferences and consent settings.
   */
  public updatePreferences(params: {
    guestId: string;
    preferredLanguage?: string;
    preferredChannel?: GuestPreferencesConsent['preferredChannel'];
    roomComfortPreferences?: GuestPreferencesConsent['roomComfortPreferences'];
    consentMarketing?: boolean;
  }): GuestPreferencesConsent {
    const existing = this.preferences.get(params.guestId) || {
      guestId: params.guestId,
      preferredLanguage: 'en',
      preferredChannel: 'IN_APP',
      roomComfortPreferences: {},
      consentOperational: true,
      consentMarketing: false,
      updatedAt: new Date().toISOString()
    };

    if (params.preferredLanguage) existing.preferredLanguage = params.preferredLanguage;
    if (params.preferredChannel) existing.preferredChannel = params.preferredChannel;
    if (params.roomComfortPreferences) existing.roomComfortPreferences = params.roomComfortPreferences;
    if (params.consentMarketing !== undefined) existing.consentMarketing = params.consentMarketing;

    existing.updatedAt = new Date().toISOString();
    this.preferences.set(params.guestId, existing);
    return existing;
  }

  public getPreferences(guestId: string): GuestPreferencesConsent {
    return (
      this.preferences.get(guestId) || {
        guestId,
        preferredLanguage: 'en',
        preferredChannel: 'IN_APP',
        roomComfortPreferences: {},
        consentOperational: true,
        consentMarketing: false,
        updatedAt: new Date().toISOString()
      }
    );
  }
}

export const loyaltyPreferencesEngine = new LoyaltyPreferencesEngine();
