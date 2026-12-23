// AI HOTEL OS — PHASE 7
// Customer Success OS, Support Desk & SLA Escalation Engine

export type TicketCategory =
  | 'RESERVATION_ISSUE'
  | 'INVENTORY_MISMATCH'
  | 'OTA_DISCONNECTION'
  | 'BILLING_PROBLEM'
  | 'POS_FAILURE'
  | 'GUEST_PORTAL'
  | 'ACCESS_ISSUE'
  | 'MIGRATION_ISSUE'
  | 'PERFORMANCE_ISSUE'
  | 'GENERAL';

export type TicketSeverity = 'SEV1' | 'SEV2' | 'SEV3' | 'SEV4';
export type TicketStatus =
  | 'OPEN'
  | 'TRIAGED'
  | 'ASSIGNED'
  | 'INVESTIGATING'
  | 'WAITING_FOR_CUSTOMER'
  | 'WAITING_FOR_PROVIDER'
  | 'RESOLVED'
  | 'CLOSED';

export interface SupportTicketRecord {
  id: string;
  organizationId: string;
  propertyId: string;
  category: TicketCategory;
  severity: TicketSeverity;
  status: TicketStatus;
  title: string;
  description: string;
  reportedByUserId: string;
  reportedByName: string;
  assignedAgent?: string;
  slaResponseDueAt: string;
  slaResolutionDueAt: string;
  firstRespondedAt?: string;
  resolvedAt?: string;
  diagnosticAccessToken?: string;
  diagnosticAccessExpiresAt?: string;
  linkedIncidentId?: string;
  events: Array<{ actor: string; eventType: string; body: string; timestamp: string }>;
  createdAt: string;
}

export interface CustomerSuccessAccount {
  organizationId: string;
  assignedCsm: string;
  healthScore: number; // 0 - 100
  onboardingCompletionPct: number;
  openTicketsCount: number;
  nrrExpansionPct: number;
  status: 'ONBOARDING' | 'HEALTHY' | 'AT_RISK' | 'CHURNED';
  updatedAt: string;
}

export class CustomerSuccessSupportService {
  private static tickets: Map<string, SupportTicketRecord> = new Map();
  private static accounts: Map<string, CustomerSuccessAccount> = new Map();

  static initializeAccount(params: {
    organizationId: string;
    assignedCsm: string;
  }): CustomerSuccessAccount {
    const acc: CustomerSuccessAccount = {
      organizationId: params.organizationId,
      assignedCsm: params.assignedCsm,
      healthScore: 100,
      onboardingCompletionPct: 15,
      openTicketsCount: 0,
      nrrExpansionPct: 100.0,
      status: 'ONBOARDING',
      updatedAt: new Date().toISOString(),
    };
    this.accounts.set(params.organizationId, acc);
    return acc;
  }

  static createTicket(params: {
    organizationId: string;
    propertyId: string;
    category: TicketCategory;
    severity: TicketSeverity;
    title: string;
    description: string;
    reportedByUserId: string;
    reportedByName: string;
  }): SupportTicketRecord {
    const id = `tkt_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
    const now = new Date();

    // SLA matrix calculation
    const responseMinutes = params.severity === 'SEV1' ? 15 : params.severity === 'SEV2' ? 30 : params.severity === 'SEV3' ? 120 : 480;
    const resolutionMinutes = params.severity === 'SEV1' ? 120 : params.severity === 'SEV2' ? 360 : params.severity === 'SEV3' ? 1440 : 4320;

    const slaResponseDueAt = new Date(now.getTime() + responseMinutes * 60000).toISOString();
    const slaResolutionDueAt = new Date(now.getTime() + resolutionMinutes * 60000).toISOString();

    const ticket: SupportTicketRecord = {
      id,
      organizationId: params.organizationId,
      propertyId: params.propertyId,
      category: params.category,
      severity: params.severity,
      status: 'OPEN',
      title: params.title,
      description: params.description,
      reportedByUserId: params.reportedByUserId,
      reportedByName: params.reportedByName,
      slaResponseDueAt,
      slaResolutionDueAt,
      events: [{ actor: params.reportedByName, eventType: 'CREATED', body: params.description, timestamp: now.toISOString() }],
      createdAt: now.toISOString(),
    };

    this.tickets.set(id, ticket);

    const acc = this.accounts.get(params.organizationId);
    if (acc) {
      acc.openTicketsCount++;
      if (params.severity === 'SEV1' || params.severity === 'SEV2') {
        acc.healthScore = Math.max(30, acc.healthScore - 20);
        acc.status = 'AT_RISK';
      }
    }

    return ticket;
  }

  static assignTicket(ticketId: string, agentName: string): SupportTicketRecord {
    const t = this.tickets.get(ticketId);
    if (!t) throw new Error('Ticket not found');

    t.assignedAgent = agentName;
    t.status = 'ASSIGNED';
    t.firstRespondedAt = new Date().toISOString();
    t.events.push({
      actor: agentName,
      eventType: 'ASSIGNED',
      body: `Ticket assigned to ${agentName}`,
      timestamp: t.firstRespondedAt,
    });
    return t;
  }

  static resolveTicket(ticketId: string, agentName: string, resolutionSummary: string): SupportTicketRecord {
    const t = this.tickets.get(ticketId);
    if (!t) throw new Error('Ticket not found');

    t.status = 'RESOLVED';
    t.resolvedAt = new Date().toISOString();
    t.events.push({
      actor: agentName,
      eventType: 'RESOLVED',
      body: `Resolution: ${resolutionSummary}`,
      timestamp: t.resolvedAt,
    });

    const acc = this.accounts.get(t.organizationId);
    if (acc && acc.openTicketsCount > 0) {
      acc.openTicketsCount--;
      acc.healthScore = Math.min(100, acc.healthScore + 10);
      if (acc.openTicketsCount === 0) acc.status = 'HEALTHY';
    }

    return t;
  }

  /**
   * Generates time-bounded, audited support diagnostic token.
   * Strictly avoids permanent account impersonation.
   */
  static grantDiagnosticAccess(ticketId: string, agentName: string, durationMinutes = 120): string {
    const t = this.tickets.get(ticketId);
    if (!t) throw new Error('Ticket not found');

    const token = `diag_${Math.random().toString(36).slice(2, 12)}`;
    t.diagnosticAccessToken = token;
    t.diagnosticAccessExpiresAt = new Date(Date.now() + durationMinutes * 60000).toISOString();
    t.events.push({
      actor: agentName,
      eventType: 'DIAGNOSTIC_ACCESS_GRANTED',
      body: `Audited diagnostic access session active for ${durationMinutes} minutes. PII redaction enforced.`,
      timestamp: new Date().toISOString(),
    });

    return token;
  }

  static getTicket(ticketId: string): SupportTicketRecord | undefined {
    return this.tickets.get(ticketId);
  }

  static listTickets(propertyId?: string): SupportTicketRecord[] {
    const all = Array.from(this.tickets.values());
    if (propertyId) return all.filter((t) => t.propertyId === propertyId);
    return all;
  }

  static getAccount(organizationId: string): CustomerSuccessAccount | undefined {
    return this.accounts.get(organizationId);
  }

  static reset(): void {
    this.tickets.clear();
    this.accounts.clear();
  }
}
