// AI HOTEL OS — PHASE 5 ULTIMATE V3
// Corporate Contract Engine & Concurrency-Safe Credit Exposure Manager
// All monetary values in integer minor units (cents / paise)

export interface CorporatePolicyRule {
  maxRatePerNightCents: number;
  requiresManagerApproval: boolean;
  allowedRoomCategories: string[];
}

export interface CorporateCreditAccount {
  id: string;
  organizationId: string;
  companyName: string;
  code: string;
  approvedCreditLimitCents: number;
  postedReceivablesCents: number;
  committedPendingExposureCents: number;
  policy: CorporatePolicyRule;
  isActive: boolean;
}

export class CorporateContractEngine {
  private static accounts: Map<string, CorporateCreditAccount> = new Map();

  static registerAccount(account: {
    id: string;
    organizationId: string;
    companyName: string;
    code: string;
    creditLimitCents: number;
    maxRatePerNightCents?: number;
    requiresManagerApproval?: boolean;
    allowedRoomCategories?: string[];
  }): CorporateCreditAccount {
    const acc: CorporateCreditAccount = {
      id: account.id,
      organizationId: account.organizationId,
      companyName: account.companyName,
      code: account.code.toUpperCase().trim(),
      approvedCreditLimitCents: account.creditLimitCents,
      postedReceivablesCents: 0,
      committedPendingExposureCents: 0,
      policy: {
        maxRatePerNightCents: account.maxRatePerNightCents ?? 25000,
        requiresManagerApproval: account.requiresManagerApproval ?? false,
        allowedRoomCategories: account.allowedRoomCategories ?? ['standard_room', 'deluxe_room'],
      },
      isActive: true,
    };
    this.accounts.set(acc.code, acc);
    return acc;
  }

  /**
   * Evaluates corporate travel policy and checks for violations.
   */
  static evaluatePolicy(code: string, nightlyRateCents: number, roomCategory: string): { isCompliant: boolean; violationReason?: string } {
    const acc = this.accounts.get(code.toUpperCase().trim());
    if (!acc || !acc.isActive) return { isCompliant: false, violationReason: 'Corporate account inactive or not found' };

    if (nightlyRateCents > acc.policy.maxRatePerNightCents) {
      return {
        isCompliant: false,
        violationReason: `Rate (${nightlyRateCents / 100}) exceeds corporate maximum ceiling (${acc.policy.maxRatePerNightCents / 100})`,
      };
    }

    if (!acc.policy.allowedRoomCategories.includes(roomCategory)) {
      return {
        isCompliant: false,
        violationReason: `Room category '${roomCategory}' is not permitted under corporate travel policy.`,
      };
    }

    return { isCompliant: true };
  }

  /**
   * Atomically locks credit exposure for a booking. Rejects if posted + pending + new exceeds approved limit.
   */
  static reserveCreditExposure(code: string, bookingAmountCents: number): { success: boolean; totalExposureCents: number; error?: string } {
    const acc = this.accounts.get(code.toUpperCase().trim());
    if (!acc || !acc.isActive) return { success: false, totalExposureCents: 0, error: 'Corporate account not found' };

    const totalCurrentExposure = acc.postedReceivablesCents + acc.committedPendingExposureCents;
    if (totalCurrentExposure + bookingAmountCents > acc.approvedCreditLimitCents) {
      return {
        success: false,
        totalExposureCents: totalCurrentExposure,
        error: `Credit exposure limit exceeded: limit is ${acc.approvedCreditLimitCents / 100}, requested exposure is ${(totalCurrentExposure + bookingAmountCents) / 100}`,
      };
    }

    acc.committedPendingExposureCents += bookingAmountCents;
    return {
      success: true,
      totalExposureCents: acc.postedReceivablesCents + acc.committedPendingExposureCents,
    };
  }

  static finalizeBilledReceivable(code: string, bookingAmountCents: number): void {
    const acc = this.accounts.get(code.toUpperCase().trim());
    if (!acc) return;
    acc.committedPendingExposureCents = Math.max(0, acc.committedPendingExposureCents - bookingAmountCents);
    acc.postedReceivablesCents += bookingAmountCents;
  }

  static releaseCreditExposure(code: string, bookingAmountCents: number): void {
    const acc = this.accounts.get(code.toUpperCase().trim());
    if (!acc) return;
    acc.committedPendingExposureCents = Math.max(0, acc.committedPendingExposureCents - bookingAmountCents);
  }

  static getAccount(code: string): CorporateCreditAccount | undefined {
    return this.accounts.get(code.toUpperCase().trim());
  }

  static reset(): void {
    this.accounts.clear();
  }
}
