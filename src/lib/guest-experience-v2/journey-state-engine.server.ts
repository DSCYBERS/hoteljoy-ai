/**
 * Phase 12 V2: Guest Journey State Engine & Deterministic Timeline Projection
 * Event-Driven Stage Lifecycle, Blocker Management & Live Timeline Sync
 */

export type JourneyStage =
  | 'BOOKING_CONFIRMED'
  | 'PRE_ARRIVAL'
  | 'IDENTITY_PENDING'
  | 'CHECK_IN_PENDING'
  | 'IN_HOUSE'
  | 'CHECKOUT_REQUESTED'
  | 'CHECKED_OUT'
  | 'POST_STAY';

export type TimelineItemStatus = 'COMPLETED' | 'ACTIVE' | 'UPCOMING' | 'BLOCKED';

export interface JourneyBlocker {
  code: string;
  category: 'REGULATORY_ID' | 'PAYMENT_DEPOSIT' | 'HOUSEKEEPING' | 'MAINTENANCE' | 'TERMS_SIGNATURE';
  title: string;
  description: string;
  resolutionUrl?: string;
  isResolved: boolean;
  resolvedAt?: string;
}

export interface TimelineEventItem {
  id: string;
  stage: JourneyStage;
  status: TimelineItemStatus;
  timestamp: string;
  title: string;
  description: string;
  actionRequired?: boolean;
  actionUrl?: string;
}

export interface GuestJourneyProjection {
  id: string;
  tenantId: string;
  propertyId: string;
  reservationId: string;
  primaryGuestNodeId: string;
  currentStage: JourneyStage;
  blockers: JourneyBlocker[];
  timeline: TimelineEventItem[];
  roomNumber?: string;
  lastReconciledAt: string;
  createdAt: string;
  updatedAt: string;
}

export class JourneyStateEngineService {
  private projections: Map<string, GuestJourneyProjection> = new Map();

  public reset(): void {
    this.projections.clear();
  }

  /**
   * Initializes or gets a guest journey projection for a reservation.
   */
  public initializeJourney(params: {
    tenantId: string;
    propertyId: string;
    reservationId: string;
    primaryGuestNodeId: string;
    hoursUntilArrival?: number;
    hasIdentityPending?: boolean;
    roomCleanInspected?: boolean;
    roomNumber?: string;
  }): GuestJourneyProjection {
    const id = `journey_${params.tenantId}_${params.reservationId}`;
    const now = new Date().toISOString();

    const blockers: JourneyBlocker[] = [];
    if (params.hasIdentityPending) {
      blockers.push({
        code: 'PASSPORT_VERIFICATION_REQUIRED',
        category: 'REGULATORY_ID',
        title: 'Government ID / Passport Required',
        description: 'Local hotel regulations require an ID upload or presentation before room check-in.',
        resolutionUrl: '/guest/prearrival/identity',
        isResolved: false,
      });
    }

    let initialStage: JourneyStage = 'BOOKING_CONFIRMED';
    const hours = params.hoursUntilArrival ?? 48;

    if (hours <= 72 && hours > 0) {
      initialStage = 'PRE_ARRIVAL';
    }

    if (blockers.some((b) => !b.isResolved)) {
      initialStage = 'IDENTITY_PENDING';
    }

    const projection: GuestJourneyProjection = {
      id,
      tenantId: params.tenantId,
      propertyId: params.propertyId,
      reservationId: params.reservationId,
      primaryGuestNodeId: params.primaryGuestNodeId,
      currentStage: initialStage,
      blockers,
      timeline: this.buildTimelineProjection(initialStage, blockers, params.roomNumber),
      roomNumber: params.roomNumber,
      lastReconciledAt: now,
      createdAt: now,
      updatedAt: now,
    };

    this.projections.set(params.reservationId, projection);
    return projection;
  }

  public getJourney(reservationId: string): GuestJourneyProjection | undefined {
    return this.projections.get(reservationId);
  }

  /**
   * Resolves a blocker and advances the journey stage.
   */
  public resolveBlocker(reservationId: string, blockerCode: string): GuestJourneyProjection {
    const projection = this.projections.get(reservationId);
    if (!projection) {
      throw new Error(`Journey projection not found for reservation: ${reservationId}`);
    }

    const blocker = projection.blockers.find((b) => b.code === blockerCode);
    if (blocker) {
      blocker.isResolved = true;
      blocker.resolvedAt = new Date().toISOString();
    }

    const unresolved = projection.blockers.filter((b) => !b.isResolved);
    if (unresolved.length === 0 && projection.currentStage === 'IDENTITY_PENDING') {
      projection.currentStage = 'CHECK_IN_PENDING';
    }

    projection.timeline = this.buildTimelineProjection(
      projection.currentStage,
      projection.blockers,
      projection.roomNumber
    );
    projection.lastReconciledAt = new Date().toISOString();
    projection.updatedAt = new Date().toISOString();

    this.projections.set(reservationId, projection);
    return projection;
  }

  /**
   * Reconciles journey state with authoritative PMS / Hotel events.
   */
  public transitionStage(
    reservationId: string,
    newStage: JourneyStage,
    meta?: { roomNumber?: string; blocker?: JourneyBlocker }
  ): GuestJourneyProjection {
    const projection = this.projections.get(reservationId);
    if (!projection) {
      throw new Error(`Journey projection not found: ${reservationId}`);
    }

    if (meta?.roomNumber) {
      projection.roomNumber = meta.roomNumber;
    }

    if (meta?.blocker) {
      projection.blockers.push(meta.blocker);
    }

    projection.currentStage = newStage;
    projection.timeline = this.buildTimelineProjection(newStage, projection.blockers, projection.roomNumber);
    projection.lastReconciledAt = new Date().toISOString();
    projection.updatedAt = new Date().toISOString();

    this.projections.set(reservationId, projection);
    return projection;
  }

  /**
   * Constructs the deterministic 8-stage timeline projection.
   */
  private buildTimelineProjection(
    currentStage: JourneyStage,
    blockers: JourneyBlocker[],
    roomNumber?: string
  ): TimelineEventItem[] {
    const stageOrder: JourneyStage[] = [
      'BOOKING_CONFIRMED',
      'PRE_ARRIVAL',
      'IDENTITY_PENDING',
      'CHECK_IN_PENDING',
      'IN_HOUSE',
      'CHECKOUT_REQUESTED',
      'CHECKED_OUT',
      'POST_STAY',
    ];

    const stageTitles: Record<JourneyStage, { title: string; desc: string }> = {
      BOOKING_CONFIRMED: {
        title: 'Reservation Confirmed',
        desc: 'Booking confirmed and secured across hotel systems.',
      },
      PRE_ARRIVAL: {
        title: 'Pre-Arrival Customization',
        desc: 'Select preferences, dietary notes, and estimated arrival time.',
      },
      IDENTITY_PENDING: {
        title: 'Identity Verification Required',
        desc: 'Upload government-issued identification for contactless key authorization.',
      },
      CHECK_IN_PENDING: {
        title: 'Room Preparation',
        desc: 'Housekeeping and smart climate pre-conditioning in progress.',
      },
      IN_HOUSE: {
        title: 'In-House Stay Active',
        desc: roomNumber
          ? `Welcome to Room ${roomNumber}. Mobile key and room service active.`
          : 'Welcome to your room. Mobile key and room service active.',
      },
      CHECKOUT_REQUESTED: {
        title: 'Express Checkout Review',
        desc: 'Review final folio charges and settle account digitally.',
      },
      CHECKED_OUT: {
        title: 'Checked Out',
        desc: 'Folio settled. Digital key deactivated.',
      },
      POST_STAY: {
        title: 'Stay Completed & Loyalty Points Credited',
        desc: 'Thank you for your stay. Loyalty points credited to your member balance.',
      },
    };

    const currentIndex = stageOrder.indexOf(currentStage);
    const hasUnresolvedBlockers = blockers.some((b) => !b.isResolved);

    return stageOrder.map((stage, idx) => {
      let status: TimelineItemStatus = 'UPCOMING';
      if (idx < currentIndex) {
        status = 'COMPLETED';
      } else if (idx === currentIndex) {
        status = hasUnresolvedBlockers && stage === 'IDENTITY_PENDING' ? 'BLOCKED' : 'ACTIVE';
      }

      const info = stageTitles[stage];
      return {
        id: `tl_${stage.toLowerCase()}`,
        stage,
        status,
        timestamp: new Date().toISOString(),
        title: info.title,
        description: info.desc,
        actionRequired: status === 'BLOCKED' || (status === 'ACTIVE' && stage === 'PRE_ARRIVAL'),
        actionUrl: stage === 'IDENTITY_PENDING' ? '/guest/prearrival/identity' : undefined,
      };
    });
  }
}

export const journeyStateEngine = new JourneyStateEngineService();
