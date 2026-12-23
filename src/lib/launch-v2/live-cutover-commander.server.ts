// AI HOTEL OS — PHASE 7 V2
// Live Cutover Commander & War Room: Checkpoint Recovery, Recovery Decision Engine & Post-Cutover Protection

export type CutoverPhase =
  | 'STANDBY'
  | 'PRE_CUTOVER_FREEZE'
  | 'DELTA_SYNC'
  | 'RECONCILIATION_VERIFY'
  | 'DISTRIBUTION_TAKEOVER'
  | 'POST_GO_LIVE_MONITORING'
  | 'COMPLETED'
  | 'ROLLED_BACK';

export interface CutoverCheckpoint {
  stepIndex: number;
  name: string;
  phase: CutoverPhase;
  status: 'PENDING' | 'RUNNING' | 'COMPLETED' | 'FAILED';
  startedAt?: string;
  completedAt?: string;
}

export interface ConfirmedPostCutoverBooking {
  bookingId: string;
  propertyId: string;
  guestName: string;
  totalCents: number;
  confirmedAt: string;
  preservedInRollback: true;
}

export interface WarRoomSession {
  sessionId: string;
  propertyId: string;
  commander: string;
  currentPhase: CutoverPhase;
  currentStepIndex: number;
  checkpoints: CutoverCheckpoint[];
  confirmedPostCutoverBookings: ConfirmedPostCutoverBooking[];
  recoveryDecision?: {
    action: 'FORWARD_FIX' | 'CONTROLLED_ROLLBACK';
    reason: string;
    decidedBy: string;
    decidedAt: string;
  };
  logs: Array<{ timestamp: string; level: 'INFO' | 'WARN' | 'ERROR'; message: string }>;
  isCompleted: boolean;
}

export class LiveCutoverCommanderService {
  private static sessions: Map<string, WarRoomSession> = new Map();

  public static reset(): void {
    this.sessions.clear();
  }

  /**
   * Initializes War Room cutover session
   */
  public static startWarRoom(params: {
    propertyId: string;
    commander: string;
  }): WarRoomSession {
    const sessionId = `wr_${params.propertyId}_${Date.now()}`;
    const checkpoints: CutoverCheckpoint[] = [
      { stepIndex: 1, name: 'Legacy Freeze & Read-Only Lock', phase: 'PRE_CUTOVER_FREEZE', status: 'PENDING' },
      { stepIndex: 2, name: 'Final Pass D Cutover Delta Sync', phase: 'DELTA_SYNC', status: 'PENDING' },
      { stepIndex: 3, name: 'Inventory & Financial Reconciliation', phase: 'RECONCILIATION_VERIFY', status: 'PENDING' },
      { stepIndex: 4, name: 'Channel Manager Single-Writer Switch', phase: 'DISTRIBUTION_TAKEOVER', status: 'PENDING' },
      { stepIndex: 5, name: 'Live Traffic & Monitoring Stabilization', phase: 'POST_GO_LIVE_MONITORING', status: 'PENDING' },
    ];

    const session: WarRoomSession = {
      sessionId,
      propertyId: params.propertyId,
      commander: params.commander,
      currentPhase: 'STANDBY',
      currentStepIndex: 0,
      checkpoints,
      confirmedPostCutoverBookings: [],
      logs: [{ timestamp: new Date().toISOString(), level: 'INFO', message: `War room initialized for property ${params.propertyId}` }],
      isCompleted: false,
    };

    this.sessions.set(params.propertyId, session);
    return session;
  }

  /**
   * Advance to next step in cutover sequence
   */
  public static advanceCheckpoint(propertyId: string): WarRoomSession {
    const session = this.sessions.get(propertyId);
    if (!session) throw new Error(`War Room session for property ${propertyId} not found`);

    if (session.currentStepIndex > 0) {
      const prev = session.checkpoints[session.currentStepIndex - 1];
      prev.status = 'COMPLETED';
      prev.completedAt = new Date().toISOString();
    }

    if (session.currentStepIndex < session.checkpoints.length) {
      session.currentStepIndex++;
      const current = session.checkpoints[session.currentStepIndex - 1];
      current.status = 'RUNNING';
      current.startedAt = new Date().toISOString();
      session.currentPhase = current.phase;
      session.logs.push({
        timestamp: new Date().toISOString(),
        level: 'INFO',
        message: `Advanced to checkpoint ${current.stepIndex}: ${current.name}`,
      });
    } else {
      session.currentPhase = 'COMPLETED';
      session.isCompleted = true;
      session.logs.push({
        timestamp: new Date().toISOString(),
        level: 'INFO',
        message: `Cutover successfully completed for property ${propertyId}!`,
      });
    }

    return session;
  }

  /**
   * Simulates a worker crash during a step and recovers state cleanly
   */
  public static recoverFromWorkerCrash(propertyId: string): WarRoomSession {
    const session = this.sessions.get(propertyId);
    if (!session) throw new Error(`War Room session for property ${propertyId} not found`);

    session.logs.push({
      timestamp: new Date().toISOString(),
      level: 'WARN',
      message: `Worker process crashed at checkpoint ${session.currentStepIndex}. Initiating state reconstruction.`,
    });

    // Reconstruct and resume running checkpoint
    if (session.currentStepIndex > 0 && session.currentStepIndex <= session.checkpoints.length) {
      const activeStep = session.checkpoints[session.currentStepIndex - 1];
      activeStep.status = 'RUNNING';
      session.logs.push({
        timestamp: new Date().toISOString(),
        level: 'INFO',
        message: `Resumed checkpoint ${activeStep.stepIndex}: ${activeStep.name} from checkpoint store.`,
      });
    }

    return session;
  }

  /**
   * Records a live booking created post-cutover
   */
  public static recordPostCutoverBooking(params: {
    propertyId: string;
    bookingId: string;
    guestName: string;
    totalCents: number;
  }): ConfirmedPostCutoverBooking {
    const session = this.sessions.get(params.propertyId);
    if (!session) throw new Error(`War Room session for property ${params.propertyId} not found`);

    const booking: ConfirmedPostCutoverBooking = {
      bookingId: params.bookingId,
      propertyId: params.propertyId,
      guestName: params.guestName,
      totalCents: params.totalCents,
      confirmedAt: new Date().toISOString(),
      preservedInRollback: true,
    };

    session.confirmedPostCutoverBookings.push(booking);
    session.logs.push({
      timestamp: new Date().toISOString(),
      level: 'INFO',
      message: `Confirmed new post-cutover booking ${booking.bookingId} (${booking.guestName})`,
    });

    return booking;
  }

  /**
   * Recovery Decision Engine: evaluates FORWARD_FIX vs CONTROLLED_ROLLBACK
   */
  public static decideRecovery(params: {
    propertyId: string;
    action: 'FORWARD_FIX' | 'CONTROLLED_ROLLBACK';
    reason: string;
    decidedBy: string;
  }): WarRoomSession {
    const session = this.sessions.get(params.propertyId);
    if (!session) throw new Error(`War Room session for property ${params.propertyId} not found`);

    session.recoveryDecision = {
      action: params.action,
      reason: params.reason,
      decidedBy: params.decidedBy,
      decidedAt: new Date().toISOString(),
    };

    if (params.action === 'CONTROLLED_ROLLBACK') {
      session.currentPhase = 'ROLLED_BACK';
      session.logs.push({
        timestamp: new Date().toISOString(),
        level: 'ERROR',
        message: `Controlled rollback triggered: ${params.reason}. Preserving ${session.confirmedPostCutoverBookings.length} live bookings created post-cutover.`,
      });
    } else {
      session.logs.push({
        timestamp: new Date().toISOString(),
        level: 'WARN',
        message: `Forward-fix applied: ${params.reason}. Resuming live operation.`,
      });
    }

    return session;
  }

  public static getSession(propertyId: string): WarRoomSession | undefined {
    return this.sessions.get(propertyId);
  }
}
