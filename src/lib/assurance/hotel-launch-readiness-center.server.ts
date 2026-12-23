/**
 * Phase 15: Hotel Launch Readiness Center & 12-State Gate Control Plane
 * Manages property pre-flight checklists, blocker tracking, stakeholder
 * sign-offs, and go-live gating from NOT_STARTED through PRODUCTION_READY and LIVE.
 */

export type LaunchGateState =
  | 'NOT_STARTED'
  | 'ASSESSING'
  | 'BLOCKED'
  | 'REMEDIATION'
  | 'PILOT_READY'
  | 'PILOT_IN_PROGRESS'
  | 'PILOT_VERIFIED'
  | 'PRODUCTION_READY'
  | 'LIVE'
  | 'DEGRADED'
  | 'SUSPENDED'
  | 'ARCHIVED';

export type StakeholderRole = 'GENERAL_MANAGER' | 'FINANCIAL_CONTROLLER' | 'REVENUE_MANAGER' | 'ASSURANCE_LEAD';

export interface BlockerItem {
  id: string;
  category: 'INVENTORY' | 'FINANCE' | 'SECURITY' | 'OTA_MAPPING' | 'LEGAL_COMPLIANCE';
  title: string;
  severity: 'BLOCKING' | 'WARNING';
  isResolved: boolean;
}

export interface LaunchGateRecord {
  propertyId: string;
  propertyName: string;
  gateState: LaunchGateState;
  blockers: BlockerItem[];
  isLiveReady: boolean;
  cutoverScheduledAt?: string;
  actualLiveAt?: string;
  createdAt: string;
  updatedAt: string;
}

export interface LaunchApprovalRecord {
  propertyId: string;
  role: StakeholderRole;
  signerName: string;
  signerTitle: string;
  status: 'PENDING' | 'SIGNED_OFF' | 'REJECTED';
  signedAt?: string;
  notes?: string;
}

export class HotelLaunchReadinessCenterService {
  private propertyGates: Map<string, LaunchGateRecord> = new Map();
  private approvals: Map<string, LaunchApprovalRecord[]> = new Map(); // propertyId -> approvals

  public registerProperty(propertyId: string, propertyName: string): LaunchGateRecord {
    const record: LaunchGateRecord = {
      propertyId,
      propertyName,
      gateState: 'NOT_STARTED',
      blockers: [],
      isLiveReady: false,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    this.propertyGates.set(propertyId, record);

    const defaultApprovals: LaunchApprovalRecord[] = [
      { propertyId, role: 'GENERAL_MANAGER', signerName: '', signerTitle: 'General Manager', status: 'PENDING' },
      { propertyId, role: 'FINANCIAL_CONTROLLER', signerName: '', signerTitle: 'Chief Financial Officer', status: 'PENDING' },
      { propertyId, role: 'REVENUE_MANAGER', signerName: '', signerTitle: 'Director of Revenue Management', status: 'PENDING' },
      { propertyId, role: 'ASSURANCE_LEAD', signerName: '', signerTitle: 'VP of Platform Assurance', status: 'PENDING' },
    ];
    this.approvals.set(propertyId, defaultApprovals);

    return record;
  }

  public addBlocker(propertyId: string, blocker: Omit<BlockerItem, 'id' | 'isResolved'>): BlockerItem {
    const gate = this.propertyGates.get(propertyId);
    if (!gate) {
      throw new Error(`Property ${propertyId} not registered in launch center`);
    }

    const item: BlockerItem = {
      ...blocker,
      id: `blk-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
      isResolved: false,
    };

    gate.blockers.push(item);
    if (blocker.severity === 'BLOCKING') {
      gate.gateState = 'BLOCKED';
      gate.isLiveReady = false;
    }
    gate.updatedAt = new Date().toISOString();
    this.propertyGates.set(propertyId, gate);

    return item;
  }

  public resolveBlocker(propertyId: string, blockerId: string): void {
    const gate = this.propertyGates.get(propertyId);
    if (!gate) return;

    const b = gate.blockers.find((item) => item.id === blockerId);
    if (b) {
      b.isResolved = true;
    }

    const unresolvedBlockings = gate.blockers.filter((item) => !item.isResolved && item.severity === 'BLOCKING');
    if (unresolvedBlockings.length === 0 && gate.gateState === 'BLOCKED') {
      gate.gateState = 'ASSESSING';
    }
    gate.updatedAt = new Date().toISOString();
    this.propertyGates.set(propertyId, gate);
  }

  public updateGateState(propertyId: string, nextState: LaunchGateState): LaunchGateRecord {
    const gate = this.propertyGates.get(propertyId);
    if (!gate) {
      throw new Error(`Property ${propertyId} not found`);
    }

    const unresolvedBlockings = gate.blockers.filter((item) => !item.isResolved && item.severity === 'BLOCKING');
    if (unresolvedBlockings.length > 0 && (nextState === 'PILOT_READY' || nextState === 'PRODUCTION_READY' || nextState === 'LIVE')) {
      throw new Error(`Cannot transition to ${nextState}: ${unresolvedBlockings.length} unresolved blocking issues present`);
    }

    gate.gateState = nextState;
    if (nextState === 'LIVE') {
      gate.actualLiveAt = new Date().toISOString();
      gate.isLiveReady = true;
    } else if (nextState === 'PRODUCTION_READY') {
      gate.isLiveReady = true;
    }

    gate.updatedAt = new Date().toISOString();
    this.propertyGates.set(propertyId, gate);
    return gate;
  }

  public recordSignOff(
    propertyId: string,
    role: StakeholderRole,
    signerName: string,
    notes?: string
  ): LaunchApprovalRecord {
    const apps = this.approvals.get(propertyId) || [];
    const app = apps.find((a) => a.role === role);
    if (!app) {
      throw new Error(`Role ${role} not found in property approvals`);
    }

    app.signerName = signerName;
    app.status = 'SIGNED_OFF';
    app.signedAt = new Date().toISOString();
    app.notes = notes;

    this.approvals.set(propertyId, apps);

    // If all 4 roles signed off, automatically advance gate to PRODUCTION_READY
    const allSigned = apps.every((a) => a.status === 'SIGNED_OFF');
    const gate = this.propertyGates.get(propertyId);
    if (allSigned && gate && gate.gateState === 'PILOT_VERIFIED') {
      gate.gateState = 'PRODUCTION_READY';
      gate.isLiveReady = true;
      gate.updatedAt = new Date().toISOString();
      this.propertyGates.set(propertyId, gate);
    }

    return app;
  }

  public getGate(propertyId: string): LaunchGateRecord | undefined {
    return this.propertyGates.get(propertyId);
  }

  public getApprovals(propertyId: string): LaunchApprovalRecord[] {
    return this.approvals.get(propertyId) || [];
  }

  public reset(): void {
    this.propertyGates.clear();
    this.approvals.clear();
  }
}

export const hotelLaunchReadinessCenter = new HotelLaunchReadinessCenterService();
