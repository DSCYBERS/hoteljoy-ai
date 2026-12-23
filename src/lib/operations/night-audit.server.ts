/**
 * Hotel Business Date & Night Audit Engine (Phase 4 Enterprise)
 * Manages the distinct hotel operating date, precheck exceptions, idempotent nightly revenue posting,
 * cashier reconciliation, and date roll-forward.
 */

import { UnifiedFolioService } from './unified-folio.server';

export type NightAuditState =
  | 'OPEN'
  | 'PRECHECK'
  | 'EXCEPTIONS_REVIEW'
  | 'POSTING'
  | 'RECONCILING'
  | 'CLOSED'
  | 'FAILED';

export interface BusinessDateConfig {
  propertyId: string;
  currentBusinessDate: string; // YYYY-MM-DD
  timezone: string;
  state: NightAuditState;
  lastClosedAt?: string;
  closedByStaffId?: string;
}

export interface NightAuditPrecheckReport {
  propertyId: string;
  businessDate: string;
  canProceedToPosting: boolean;
  unresolvedArrivalsCount: number;
  unresolvedDeparturesCount: number;
  unclosedCashierSessionsCount: number;
  activeStaysCount: number;
  exceptions: Array<{
    id: string;
    type: 'PENDING_ARRIVAL' | 'PENDING_DEPARTURE' | 'OPEN_CASHIER' | 'CREDIT_LIMIT_EXCEEDED';
    entityId: string;
    description: string;
    isOverridden: boolean;
  }>;
}

export interface NightAuditPostingResult {
  businessDate: string;
  staysProcessed: number;
  chargesPosted: number;
  totalRoomRevenueCents: number;
  totalTaxCents: number;
  skippedAlreadyPosted: number;
  errors: string[];
}

export interface NightAuditCloseReport {
  propertyId: string;
  closedBusinessDate: string;
  nextBusinessDate: string;
  closedAt: string;
  closedByStaffId: string;
  totalDailyRevenueCents: number;
  totalDailyPaymentsCents: number;
  unsettledFoliosCount: number;
  summary: string;
}

export class NightAuditEngine {
  private static businessDates: Map<string, BusinessDateConfig> = new Map();
  private static precheckReports: Map<string, NightAuditPrecheckReport> = new Map();

  /**
   * Initializes or gets the business date config for a property.
   */
  static getOrCreateBusinessDate(propertyId: string, initialDate?: string): BusinessDateConfig {
    if (!this.businessDates.has(propertyId)) {
      const today = initialDate || new Date().toISOString().slice(0, 10);
      this.businessDates.set(propertyId, {
        propertyId,
        currentBusinessDate: today,
        timezone: 'Asia/Kolkata',
        state: 'OPEN',
      });
    }
    return this.businessDates.get(propertyId)!;
  }

  static getState(propertyId: string): BusinessDateConfig {
    return this.getOrCreateBusinessDate(propertyId);
  }

  /**
   * Executes Precheck step scanning for operational exceptions before room posting.
   */
  static runPrecheck(params: {
    propertyId: string;
    activeStays: Array<{ id: string; guestName: string; status: string; checkOutDate: string }>;
    expectedArrivals: Array<{ id: string; guestName: string; status: string }>;
    openCashierSessionsCount: number;
  }): NightAuditPrecheckReport {
    const config = this.getOrCreateBusinessDate(params.propertyId);
    config.state = 'PRECHECK';

    const exceptions: NightAuditPrecheckReport['exceptions'] = [];

    // Check pending arrivals that didn't check in or cancel (no-show candidate)
    const pendingArrivals = params.expectedArrivals.filter((a) => a.status === 'confirmed');
    for (const arr of pendingArrivals) {
      exceptions.push({
        id: `exc_arr_${arr.id}`,
        type: 'PENDING_ARRIVAL',
        entityId: arr.id,
        description: `Reservation ${arr.id} (${arr.guestName}) has not checked in. Action required: Check in or mark No-Show.`,
        isOverridden: false,
      });
    }

    // Check pending departures that haven't checked out
    const overdueDepartures = params.activeStays.filter(
      (s) => s.status === 'checked_in' && s.checkOutDate <= config.currentBusinessDate
    );
    for (const dep of overdueDepartures) {
      exceptions.push({
        id: `exc_dep_${dep.id}`,
        type: 'PENDING_DEPARTURE',
        entityId: dep.id,
        description: `Stay ${dep.id} (${dep.guestName}) was scheduled to depart on or before ${config.currentBusinessDate}. Action required: Extend stay or checkout.`,
        isOverridden: false,
      });
    }

    // Check open cashier sessions
    if (params.openCashierSessionsCount > 0) {
      exceptions.push({
        id: `exc_cashier_${Date.now()}`,
        type: 'OPEN_CASHIER',
        entityId: 'cashier_sessions',
        description: `${params.openCashierSessionsCount} POS cashier shift(s) are still open. Close and reconcile drawers before night audit close.`,
        isOverridden: false,
      });
    }

    const canProceed = exceptions.length === 0;
    config.state = canProceed ? 'POSTING' : 'EXCEPTIONS_REVIEW';

    const report: NightAuditPrecheckReport = {
      propertyId: params.propertyId,
      businessDate: config.currentBusinessDate,
      canProceedToPosting: canProceed,
      unresolvedArrivalsCount: pendingArrivals.length,
      unresolvedDeparturesCount: overdueDepartures.length,
      unclosedCashierSessionsCount: params.openCashierSessionsCount,
      activeStaysCount: params.activeStays.length,
      exceptions,
    };

    this.precheckReports.set(params.propertyId, report);
    this.businessDates.set(params.propertyId, config);

    return report;
  }

  /**
   * Posts eligible nightly room rates and taxes with strict idempotency.
   * Never double-posts room revenue even if re-run following interruption.
   */
  static executeNightlyRoomPosting(params: {
    propertyId: string;
    activeStays: Array<{
      reservationId: string;
      guestName: string;
      roomNumber: string;
      nightlyRateCents: number;
      taxRatePct?: number;
    }>;
    staffId: string;
  }): NightAuditPostingResult {
    const config = this.getOrCreateBusinessDate(params.propertyId);
    config.state = 'POSTING';

    let totalRevenue = 0;
    let totalTax = 0;
    let chargesPosted = 0;
    let skipped = 0;
    const errors: string[] = [];

    for (const stay of params.activeStays) {
      const taxRate = stay.taxRatePct ?? 12.0; // 12% GST standard
      const taxCents = Math.round((stay.nightlyRateCents * taxRate) / 100);
      const idempotencyKey = `nightly_chg_${stay.reservationId}_${config.currentBusinessDate}`;

      try {
        const { isIdempotentReplay } = UnifiedFolioService.postDepartmentCharge({
          reservationId: stay.reservationId,
          category: 'ACCOMMODATION',
          description: `Room ${stay.roomNumber} accommodation charge for ${config.currentBusinessDate}`,
          amountCents: stay.nightlyRateCents,
          taxCents,
          hsnSacCode: '996311',
          sourceDepartment: 'NIGHT_AUDIT',
          sourceTransactionId: `audit_${config.currentBusinessDate}`,
          idempotencyKey,
          postedByStaffId: params.staffId,
        });

        if (isIdempotentReplay) {
          skipped += 1;
        } else {
          chargesPosted += 1;
          totalRevenue += stay.nightlyRateCents;
          totalTax += taxCents;
        }
      } catch (err: any) {
        errors.push(`Failed for stay ${stay.reservationId}: ${err.message}`);
      }
    }

    config.state = errors.length === 0 ? 'RECONCILING' : 'FAILED';
    this.businessDates.set(params.propertyId, config);

    return {
      businessDate: config.currentBusinessDate,
      staysProcessed: params.activeStays.length,
      chargesPosted,
      totalRoomRevenueCents: totalRevenue,
      totalTaxCents: totalTax,
      skippedAlreadyPosted: skipped,
      errors,
    };
  }

  /**
   * Finalizes the night audit run and safely rolls forward to the next business date.
   */
  static closeDayAndRollForward(params: {
    propertyId: string;
    closedByStaffId: string;
    unsettledFoliosCount?: number;
    totalDailyRevenueCents?: number;
    totalDailyPaymentsCents?: number;
  }): NightAuditCloseReport {
    const config = this.getOrCreateBusinessDate(params.propertyId);

    const closedDate = config.currentBusinessDate;
    // Calculate next calendar day for rollover (YYYY-MM-DD)
    const nextDateObj = new Date(`${closedDate}T00:00:00Z`);
    nextDateObj.setDate(nextDateObj.getDate() + 1);
    const nextDate = nextDateObj.toISOString().slice(0, 10);

    config.currentBusinessDate = nextDate;
    config.state = 'CLOSED';
    config.lastClosedAt = new Date().toISOString();
    config.closedByStaffId = params.closedByStaffId;

    this.businessDates.set(params.propertyId, config);

    const report: NightAuditCloseReport = {
      propertyId: params.propertyId,
      closedBusinessDate: closedDate,
      nextBusinessDate: nextDate,
      closedAt: config.lastClosedAt,
      closedByStaffId: params.closedByStaffId,
      totalDailyRevenueCents: params.totalDailyRevenueCents ?? 0,
      totalDailyPaymentsCents: params.totalDailyPaymentsCents ?? 0,
      unsettledFoliosCount: params.unsettledFoliosCount ?? 0,
      summary: `Night audit successfully closed for ${closedDate}. Operating day advanced to ${nextDate} by user ${params.closedByStaffId}.`,
    };

    return report;
  }

  /**
   * Resets in-memory stores for unit testing.
   */
  static reset(): void {
    this.businessDates.clear();
    this.precheckReports.clear();
  }
}
