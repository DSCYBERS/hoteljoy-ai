/**
 * Phase 16: Enterprise Support Command Center & Ticketing Engine
 * Manages customer support cases, priority SLAs, assignment, and immutable lifecycle events.
 */

export type CasePriority = 'P1_CRITICAL' | 'P2_MAJOR' | 'P3_STANDARD' | 'P4_LOW';
export type CaseStatus = 'OPEN' | 'INVESTIGATING' | 'AWAITING_APPROVAL' | 'RESOLVED' | 'CLOSED';

export interface SupportCase {
  id: string;
  caseNumber: string;
  organizationId: string;
  propertyId?: string;
  title: string;
  description: string;
  category: string;
  priority: CasePriority;
  status: CaseStatus;
  assignedTo?: string;
  slaBreached: boolean;
  slaDueAt: string;
  rootCause?: string;
  resolutionNotes?: string;
  createdAt: string;
  updatedAt: string;
}

export interface SupportCaseEvent {
  id: string;
  caseId: string;
  eventType: string;
  actorId: string;
  actorRole: string;
  payload: Record<string, unknown>;
  createdAt: string;
}

const PRIORITY_SLA_HOURS: Record<CasePriority, number> = {
  P1_CRITICAL: 2,
  P2_MAJOR: 6,
  P3_STANDARD: 24,
  P4_LOW: 72,
};

class SupportCaseEngine {
  private cases = new Map<string, SupportCase>();
  private events: SupportCaseEvent[] = [];
  private caseCounter = 1000;

  public createCase(params: {
    organizationId: string;
    propertyId?: string;
    title: string;
    description: string;
    category: string;
    priority: CasePriority;
    actorId: string;
    actorRole?: string;
  }): SupportCase {
    this.caseCounter += 1;
    const now = new Date();
    const dateStr = now.toISOString().slice(0, 10).replace(/-/g, '');
    const caseNumber = `CASE-${dateStr}-${this.caseCounter}`;

    const slaHours = PRIORITY_SLA_HOURS[params.priority] || 24;
    const slaDue = new Date(now.getTime() + slaHours * 3600 * 1000);

    const caseId = `case_${Math.random().toString(36).substring(2, 11)}`;
    const supportCase: SupportCase = {
      id: caseId,
      caseNumber,
      organizationId: params.organizationId,
      propertyId: params.propertyId,
      title: params.title,
      description: params.description,
      category: params.category,
      priority: params.priority,
      status: 'OPEN',
      slaBreached: false,
      slaDueAt: slaDue.toISOString(),
      createdAt: now.toISOString(),
      updatedAt: now.toISOString(),
    };

    this.cases.set(caseId, supportCase);

    this.recordEvent({
      caseId,
      eventType: 'CASE_CREATED',
      actorId: params.actorId,
      actorRole: params.actorRole ?? 'CUSTOMER',
      payload: {
        priority: params.priority,
        category: params.category,
        title: params.title,
      },
    });

    return supportCase;
  }

  public assignCase(params: {
    caseId: string;
    assigneeId: string;
    actorId: string;
  }): SupportCase {
    const supportCase = this.cases.get(params.caseId);
    if (!supportCase) {
      throw new Error(`Support case ${params.caseId} not found`);
    }

    supportCase.assignedTo = params.assigneeId;
    if (supportCase.status === 'OPEN') {
      supportCase.status = 'INVESTIGATING';
    }
    supportCase.updatedAt = new Date().toISOString();

    this.recordEvent({
      caseId: params.caseId,
      eventType: 'CASE_ASSIGNED',
      actorId: params.actorId,
      actorRole: 'DISPATCHER',
      payload: { assignedTo: params.assigneeId },
    });

    return supportCase;
  }

  public transitionStatus(params: {
    caseId: string;
    toStatus: CaseStatus;
    actorId: string;
    actorRole: string;
    rootCause?: string;
    resolutionNotes?: string;
  }): SupportCase {
    const supportCase = this.cases.get(params.caseId);
    if (!supportCase) {
      throw new Error(`Support case ${params.caseId} not found`);
    }

    const fromStatus = supportCase.status;
    supportCase.status = params.toStatus;
    supportCase.updatedAt = new Date().toISOString();

    if (params.rootCause) supportCase.rootCause = params.rootCause;
    if (params.resolutionNotes) supportCase.resolutionNotes = params.resolutionNotes;

    this.recordEvent({
      caseId: params.caseId,
      eventType: 'STATUS_TRANSITION',
      actorId: params.actorId,
      actorRole: params.actorRole,
      payload: { fromStatus, toStatus: params.toStatus, resolutionNotes: params.resolutionNotes },
    });

    return supportCase;
  }

  public recordEvent(params: {
    caseId: string;
    eventType: string;
    actorId: string;
    actorRole: string;
    payload: Record<string, unknown>;
  }): SupportCaseEvent {
    const event: SupportCaseEvent = {
      id: `evt_${Math.random().toString(36).substring(2, 11)}`,
      caseId: params.caseId,
      eventType: params.eventType,
      actorId: params.actorId,
      actorRole: params.actorRole,
      payload: params.payload,
      createdAt: new Date().toISOString(),
    };
    this.events.push(event);
    return event;
  }

  public getCase(caseId: string): SupportCase | null {
    return this.cases.get(caseId) || null;
  }

  public getCaseEvents(caseId: string): SupportCaseEvent[] {
    return this.events.filter((e) => e.caseId === caseId);
  }

  public reset(): void {
    this.cases.clear();
    this.events = [];
    this.caseCounter = 1000;
  }
}

export const supportCaseEngine = new SupportCaseEngine();
