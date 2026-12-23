/**
 * Guest Loyalty & Rewards Engine (Phase 5)
 * Manages member enrollment, tiers, auditable points ledger, atomic redemption, and liability tracking.
 */

export type LoyaltyTier = 'SILVER' | 'GOLD' | 'PLATINUM';

export interface LoyaltyMember {
  id: string;
  programId: string;
  guestId: string;
  memberNumber: string;
  tier: LoyaltyTier;
  pointsBalance: number;
  lifetimePoints: number;
  joinedAt: string;
}

export interface LoyaltyLedgerEntry {
  id: string;
  memberId: string;
  movementType: 'EARN' | 'REDEEM' | 'EXPIRE' | 'REVERSAL' | 'ADJUSTMENT';
  pointsDelta: number;
  runningBalanceAfter: number;
  referenceId?: string; // reservationId or orderId
  notes?: string;
  staffId?: string;
  createdAt: string;
}

export class LoyaltyEngine {
  private static members: Map<string, LoyaltyMember> = new Map(); // id or memberNumber -> member
  private static guestIndex: Map<string, string> = new Map(); // guestId -> memberId
  private static ledger: Map<string, LoyaltyLedgerEntry[]> = new Map(); // memberId -> entries

  /**
   * Enrolls a guest into the loyalty program.
   */
  static enrollMember(params: {
    programId: string;
    guestId: string;
    initialTier?: LoyaltyTier;
  }): LoyaltyMember {
    const existingMemberId = this.guestIndex.get(params.guestId);
    if (existingMemberId) {
      return this.members.get(existingMemberId)!;
    }

    const memberId = `lpm_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
    const memberNumber = `LOY-${Math.floor(100000 + Math.random() * 900000)}`;

    const member: LoyaltyMember = {
      id: memberId,
      programId: params.programId,
      guestId: params.guestId,
      memberNumber,
      tier: params.initialTier ?? 'SILVER',
      pointsBalance: 0,
      lifetimePoints: 0,
      joinedAt: new Date().toISOString(),
    };

    this.members.set(memberId, member);
    this.members.set(memberNumber, member);
    this.guestIndex.set(params.guestId, memberId);

    return member;
  }

  /**
   * Credits earned points from an eligible completed stay.
   */
  static creditStayPoints(params: {
    guestId: string;
    staySpendCents: number;
    reservationId: string;
  }): LoyaltyLedgerEntry {
    const memberId = this.guestIndex.get(params.guestId);
    if (!memberId) throw new Error('Guest is not enrolled in loyalty program.');

    const member = this.members.get(memberId)!;

    // Check duplicate credit for the same reservation
    const entries = this.ledger.get(memberId) ?? [];
    const alreadyCredited = entries.some(
      (e) => e.movementType === 'EARN' && e.referenceId === params.reservationId
    );
    if (alreadyCredited) {
      throw new Error(`Duplicate Reward Error: Points for reservation ${params.reservationId} have already been credited.`);
    }

    // 10 points per ₹100 spend (10000 cents = 10 points)
    const pointsEarned = Math.max(10, Math.floor(params.staySpendCents / 1000));
    const newBalance = member.pointsBalance + pointsEarned;
    member.pointsBalance = newBalance;
    member.lifetimePoints += pointsEarned;

    // Automatic Tier Progression: 10,000 pts = GOLD, 25,000 pts = PLATINUM
    if (member.lifetimePoints >= 25000) {
      member.tier = 'PLATINUM';
    } else if (member.lifetimePoints >= 10000) {
      member.tier = 'GOLD';
    }

    const entryId = `lpl_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
    const entry: LoyaltyLedgerEntry = {
      id: entryId,
      memberId,
      movementType: 'EARN',
      pointsDelta: pointsEarned,
      runningBalanceAfter: newBalance,
      referenceId: params.reservationId,
      notes: `Earned points from stay #${params.reservationId}`,
      createdAt: new Date().toISOString(),
    };

    entries.push(entry);
    this.ledger.set(memberId, entries);
    this.members.set(memberId, member);

    return entry;
  }

  /**
   * Reverses credited points when a stay is refunded or cancelled.
   */
  static reversePoints(params: {
    guestId: string;
    reservationId: string;
    reason: string;
    staffId: string;
  }): LoyaltyLedgerEntry {
    const memberId = this.guestIndex.get(params.guestId);
    if (!memberId) throw new Error('Member not found.');

    const member = this.members.get(memberId)!;
    const entries = this.ledger.get(memberId) ?? [];

    const earnEntry = entries.find(
      (e) => e.movementType === 'EARN' && e.referenceId === params.reservationId
    );
    if (!earnEntry) {
      throw new Error(`No earning record found for reservation ${params.reservationId}.`);
    }

    const pointsToReverse = earnEntry.pointsDelta;
    const newBalance = Math.max(0, member.pointsBalance - pointsToReverse);
    member.pointsBalance = newBalance;

    const entry: LoyaltyLedgerEntry = {
      id: `lpl_rev_${Date.now()}`,
      memberId,
      movementType: 'REVERSAL',
      pointsDelta: -pointsToReverse,
      runningBalanceAfter: newBalance,
      referenceId: params.reservationId,
      notes: `Reversed: ${params.reason}`,
      staffId: params.staffId,
      createdAt: new Date().toISOString(),
    };

    entries.push(entry);
    this.ledger.set(memberId, entries);
    this.members.set(memberId, member);

    return entry;
  }

  /**
   * Atomically redeems points for discounts or free services, preventing double-spending.
   */
  static redeemPoints(params: {
    guestId: string;
    pointsToRedeem: number;
    referenceId: string;
  }): { success: boolean; newBalance: number; discountCents: number } {
    const memberId = this.guestIndex.get(params.guestId);
    if (!memberId) throw new Error('Member not found.');

    const member = this.members.get(memberId)!;

    if (member.pointsBalance < params.pointsToRedeem) {
      throw new Error(`Insufficient Points: Available ${member.pointsBalance} pts, Requested ${params.pointsToRedeem} pts.`);
    }

    const newBalance = member.pointsBalance - params.pointsToRedeem;
    member.pointsBalance = newBalance;

    // 1 point = ₹0.05 (5 cents)
    const discountCents = params.pointsToRedeem * 5;

    const entry: LoyaltyLedgerEntry = {
      id: `lpl_red_${Date.now()}`,
      memberId,
      movementType: 'REDEEM',
      pointsDelta: -params.pointsToRedeem,
      runningBalanceAfter: newBalance,
      referenceId: params.referenceId,
      notes: `Redeemed ${params.pointsToRedeem} pts for ₹${(discountCents / 100).toFixed(2)} discount`,
      createdAt: new Date().toISOString(),
    };

    const entries = this.ledger.get(memberId) ?? [];
    entries.push(entry);
    this.ledger.set(memberId, entries);
    this.members.set(memberId, member);

    return { success: true, newBalance, discountCents };
  }

  /**
   * Calculates outstanding reward liability for financial reporting.
   */
  static calculateTotalRewardLiability(): { totalMembers: number; totalUnredeemedPoints: number; totalLiabilityCents: number } {
    let totalPoints = 0;
    const uniqueMembers = Array.from(this.members.values()).filter((m, i, arr) => arr.findIndex((x) => x.id === m.id) === i);

    for (const m of uniqueMembers) {
      totalPoints += m.pointsBalance;
    }

    return {
      totalMembers: uniqueMembers.length,
      totalUnredeemedPoints: totalPoints,
      totalLiabilityCents: totalPoints * 5, // 5 cents / paise per point
    };
  }

  /**
   * Resets in-memory stores for unit testing.
   */
  static reset(): void {
    this.members.clear();
    this.guestIndex.clear();
    this.ledger.clear();
  }
}

export interface LoyaltyProgramConfig {
  organizationId: string;
  program_name: string;
  points_per_dollar_spent: number;
  cents_per_point_redemption: number;
}

export class LoyaltyEngineService {
  private static programs = new Map<string, LoyaltyProgramConfig>();

  static configureProgram(params: {
    organizationId: string;
    programName: string;
    pointsPerDollarSpent?: number;
    centsPerPointRedemption?: number;
  }): LoyaltyProgramConfig {
    const config: LoyaltyProgramConfig = {
      organizationId: params.organizationId,
      program_name: params.programName,
      points_per_dollar_spent: params.pointsPerDollarSpent ?? 10,
      cents_per_point_redemption: params.centsPerPointRedemption ?? 1,
    };
    this.programs.set(params.organizationId, config);
    return config;
  }

  static getProgram(organizationId: string): LoyaltyProgramConfig | undefined {
    return this.programs.get(organizationId);
  }

  static getLiability(organizationId: string): { total_members: number; total_unredeemed_points: number; total_monetary_liability: number } {
    const liability = LoyaltyEngine.calculateTotalRewardLiability();
    return {
      total_members: liability.totalMembers,
      total_unredeemed_points: liability.totalUnredeemedPoints,
      total_monetary_liability: liability.totalLiabilityCents,
    };
  }

  static enrollMember(params: { organizationId: string; guestProfileId?: string; guestId?: string; memberNumber?: string }): LoyaltyMember {
    return LoyaltyEngine.enrollMember({
      programId: `prog_${params.organizationId}`,
      guestId: params.guestProfileId || params.guestId || `gst_${Date.now()}`,
    });
  }

  static creditStayPoints(params: any): LoyaltyLedgerEntry {
    return LoyaltyEngine.creditStayPoints(params);
  }

  static reversePoints(params: any): LoyaltyLedgerEntry {
    return LoyaltyEngine.reversePoints(params);
  }

  static redeemPoints(params: any): any {
    return LoyaltyEngine.redeemPoints(params);
  }

  static reset(): void {
    this.programs.clear();
    LoyaltyEngine.reset();
  }
}
