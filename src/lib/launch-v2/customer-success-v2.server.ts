// AI HOTEL OS — PHASE 7 V2
// Customer Success, Time-Limited Support Access, Multi-Tenant Ticket Isolation & Feature Feedback

export interface BreakGlassSupportToken {
  tokenId: string;
  propertyId: string;
  technicianName: string;
  reason: string;
  expiresAt: string; // ISO string
  isExpired: boolean;
  issuedAt: string;
}

export interface SupportTicketV2 {
  id: string;
  propertyId: string;
  title: string;
  description: string;
  priority: 'P1_CRITICAL' | 'P2_HIGH' | 'P3_NORMAL' | 'P4_LOW';
  status: 'OPEN' | 'IN_INVESTIGATION' | 'MITIGATED' | 'RESOLVED';
  slaBreached: boolean;
  assignedEngineer?: string;
  postMortem?: string;
  createdAt: string;
  resolvedAt?: string;
}

export interface CustomerFeatureRequest {
  id: string;
  propertyId: string;
  title: string;
  category: 'PMS' | 'CHANNEL_MANAGER' | 'REVENUE' | 'POS' | 'REPORTING';
  status: 'SUBMITTED' | 'TRIAGED' | 'SCHEDULED' | 'RELEASED';
  upvotes: number;
  submittedBy: string;
  targetReleaseSprint?: string;
  createdAt: string;
}

export interface SaasSubscriptionAccount {
  organizationId: string;
  planName: 'STARTER' | 'PROFESSIONAL' | 'ENTERPRISE_CHAIN';
  monthlySubscriptionFeeCents: number;
  isIsolatedFromGuestRevenue: true;
  lastBilledAt: string;
}

export class CustomerSuccessV2Service {
  private static supportTokens: Map<string, BreakGlassSupportToken> = new Map();
  private static tickets: Map<string, SupportTicketV2> = new Map();
  private static featureRequests: Map<string, CustomerFeatureRequest> = new Map();
  private static saasAccounts: Map<string, SaasSubscriptionAccount> = new Map();
  private static immutableAuditLog: Array<{
    timestamp: string;
    action: string;
    actor: string;
    propertyId: string;
    details: Record<string, any>;
  }> = [];

  public static reset(): void {
    this.supportTokens.clear();
    this.tickets.clear();
    this.featureRequests.clear();
    this.saasAccounts.clear();
    this.immutableAuditLog = [];
  }

  /**
   * Issues time-limited break-glass support access with TTL (e.g. 60 minutes)
   */
  public static issueBreakGlassToken(params: {
    propertyId: string;
    technicianName: string;
    reason: string;
    durationMinutes?: number;
  }): BreakGlassSupportToken {
    const duration = params.durationMinutes || 60;
    const expiresAt = new Date(Date.now() + duration * 60 * 1000).toISOString();
    const tokenId = `tok_bg_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;

    const token: BreakGlassSupportToken = {
      tokenId,
      propertyId: params.propertyId,
      technicianName: params.technicianName,
      reason: params.reason,
      expiresAt,
      isExpired: false,
      issuedAt: new Date().toISOString(),
    };

    this.supportTokens.set(tokenId, token);
    this.logAudit({
      action: 'ISSUE_BREAK_GLASS_TOKEN',
      actor: params.technicianName,
      propertyId: params.propertyId,
      details: { tokenId, reason: params.reason, durationMinutes: duration },
    });

    return token;
  }

  /**
   * Validates break-glass support token
   */
  public static validateToken(tokenId: string, propertyId: string): boolean {
    const token = this.supportTokens.get(tokenId);
    if (!token) return false;
    if (token.propertyId !== propertyId) return false;

    if (new Date(token.expiresAt).getTime() < Date.now()) {
      token.isExpired = true;
      return false;
    }
    return true;
  }

  /**
   * Create support ticket with property scoping
   */
  public static createTicket(params: {
    propertyId: string;
    title: string;
    description: string;
    priority: 'P1_CRITICAL' | 'P2_HIGH' | 'P3_NORMAL' | 'P4_LOW';
  }): SupportTicketV2 {
    const id = `tkt_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
    const ticket: SupportTicketV2 = {
      id,
      propertyId: params.propertyId,
      title: params.title,
      description: params.description,
      priority: params.priority,
      status: 'OPEN',
      slaBreached: false,
      createdAt: new Date().toISOString(),
    };

    this.tickets.set(id, ticket);
    this.logAudit({
      action: 'CREATE_SUPPORT_TICKET',
      actor: 'SYSTEM',
      propertyId: params.propertyId,
      details: { ticketId: id, priority: params.priority },
    });

    return ticket;
  }

  /**
   * Cross-Property Isolation Check:
   * Throws if actor from property A tries to query or access tickets belonging to property B.
   */
  public static getTicketsForProperty(requesterPropertyId: string, targetPropertyId: string): SupportTicketV2[] {
    if (requesterPropertyId !== targetPropertyId) {
      throw new Error(
        `Cross-Property Access Denied: Property '${requesterPropertyId}' cannot view tickets for '${targetPropertyId}'.`
      );
    }
    return Array.from(this.tickets.values()).filter((t) => t.propertyId === targetPropertyId);
  }

  /**
   * Resolve an incident with root cause analysis and post-mortem
   */
  public static resolveTicket(params: {
    ticketId: string;
    postMortem: string;
    resolverName: string;
  }): SupportTicketV2 {
    const ticket = this.tickets.get(params.ticketId);
    if (!ticket) throw new Error(`Ticket ${params.ticketId} not found`);

    ticket.status = 'RESOLVED';
    ticket.postMortem = params.postMortem;
    ticket.resolvedAt = new Date().toISOString();

    this.logAudit({
      action: 'RESOLVE_SUPPORT_TICKET',
      actor: params.resolverName,
      propertyId: ticket.propertyId,
      details: { ticketId: ticket.id, postMortemSummary: params.postMortem.slice(0, 100) },
    });

    return ticket;
  }

  /**
   * Register SaaS subscription billing account.
   * Guarantees that SaaS subscription fees (MRR/ARR) are isolated from hotel guest revenue.
   */
  public static registerSaasAccount(params: {
    organizationId: string;
    planName: 'STARTER' | 'PROFESSIONAL' | 'ENTERPRISE_CHAIN';
    monthlyFeeCents: number;
  }): SaasSubscriptionAccount {
    const account: SaasSubscriptionAccount = {
      organizationId: params.organizationId,
      planName: params.planName,
      monthlySubscriptionFeeCents: params.monthlyFeeCents,
      isIsolatedFromGuestRevenue: true,
      lastBilledAt: new Date().toISOString(),
    };
    this.saasAccounts.set(params.organizationId, account);
    return account;
  }

  public static getSaasAccount(organizationId: string): SaasSubscriptionAccount | undefined {
    return this.saasAccounts.get(organizationId);
  }

  /**
   * Customer feature request lifecycle
   */
  public static submitFeatureRequest(params: {
    propertyId: string;
    title: string;
    category: 'PMS' | 'CHANNEL_MANAGER' | 'REVENUE' | 'POS' | 'REPORTING';
    submittedBy: string;
  }): CustomerFeatureRequest {
    const id = `feat_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
    const feat: CustomerFeatureRequest = {
      id,
      propertyId: params.propertyId,
      title: params.title,
      category: params.category,
      status: 'SUBMITTED',
      upvotes: 1,
      submittedBy: params.submittedBy,
      createdAt: new Date().toISOString(),
    };
    this.featureRequests.set(id, feat);
    return feat;
  }

  public static advanceFeatureStatus(
    id: string,
    newStatus: 'TRIAGED' | 'SCHEDULED' | 'RELEASED',
    targetSprint?: string
  ): CustomerFeatureRequest {
    const feat = this.featureRequests.get(id);
    if (!feat) throw new Error(`Feature request ${id} not found`);
    feat.status = newStatus;
    if (targetSprint) feat.targetReleaseSprint = targetSprint;
    return feat;
  }

  public static getFeatureRequests(propertyId?: string): CustomerFeatureRequest[] {
    const all = Array.from(this.featureRequests.values());
    if (propertyId) return all.filter((f) => f.propertyId === propertyId);
    return all;
  }

  /**
   * Append-only immutable audit trail
   */
  public static logAudit(entry: {
    action: string;
    actor: string;
    propertyId: string;
    details: Record<string, any>;
  }): void {
    this.immutableAuditLog.push({
      timestamp: new Date().toISOString(),
      ...entry,
    });
  }

  public static getAuditTrail(propertyId?: string): any[] {
    if (propertyId) {
      return this.immutableAuditLog.filter((l) => l.propertyId === propertyId);
    }
    return [...this.immutableAuditLog];
  }
}
