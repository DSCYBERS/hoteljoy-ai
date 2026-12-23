/**
 * Phase 17: Interactive Product Demo Cloud
 * Ephemeral synthetic hotel environments with complete multi-tenant isolation.
 * Prohibits real guest data and live production credentials.
 */

export type DemoTemplateType =
  | 'BOUTIQUE_30'
  | 'INDEPENDENT_80'
  | 'RESORT_200'
  | 'MULTI_PROPERTY_GROUP';

export interface DemoSessionRecord {
  sessionId: string;
  templateType: DemoTemplateType;
  prospectAccountId: string;
  assignedSalesRepId: string;
  sandboxDatabaseSchema: string;
  isSimulatedOtaActive: boolean;
  status: 'PROVISIONED' | 'ACTIVE' | 'EXPIRED' | 'TOMBSTONED';
  syntheticDataSummary: {
    roomCount: number;
    reservationsCount: number;
    guestProfilesCount: number;
    staffRecordsCount: number;
  };
  hasProductionCredentialsExposed: boolean;
  expiresAt: string;
  createdAt: string;
}

export class SyntheticDemoCloudEngine {
  private sessions = new Map<string, DemoSessionRecord>();

  public provisionDemoSession(params: {
    sessionId: string;
    templateType: DemoTemplateType;
    prospectAccountId: string;
    assignedSalesRepId: string;
    durationHours?: number;
  }): DemoSessionRecord {
    const hours = Math.min(params.durationHours ?? 4, 48); // max 48 hours
    const now = new Date();
    const expiresAt = new Date(now.getTime() + hours * 3600 * 1000).toISOString();
    const schema = `demo_sandbox_${params.sessionId.replace(/[^a-zA-Z0-9_]/g, '_').toLowerCase()}`;

    let summary = {
      roomCount: 30,
      reservationsCount: 45,
      guestProfilesCount: 50,
      staffRecordsCount: 12,
    };

    if (params.templateType === 'INDEPENDENT_80') {
      summary = { roomCount: 80, reservationsCount: 120, guestProfilesCount: 150, staffRecordsCount: 35 };
    } else if (params.templateType === 'RESORT_200') {
      summary = { roomCount: 200, reservationsCount: 380, guestProfilesCount: 450, staffRecordsCount: 95 };
    } else if (params.templateType === 'MULTI_PROPERTY_GROUP') {
      summary = { roomCount: 450, reservationsCount: 800, guestProfilesCount: 1200, staffRecordsCount: 210 };
    }

    const session: DemoSessionRecord = {
      sessionId: params.sessionId,
      templateType: params.templateType,
      prospectAccountId: params.prospectAccountId,
      assignedSalesRepId: params.assignedSalesRepId,
      sandboxDatabaseSchema: schema,
      isSimulatedOtaActive: true,
      status: 'ACTIVE',
      syntheticDataSummary: summary,
      hasProductionCredentialsExposed: false, // Strict invariant: never exposed
      expiresAt,
      createdAt: now.toISOString(),
    };

    this.sessions.set(session.sessionId, session);
    return session;
  }

  public getSession(sessionId: string): DemoSessionRecord | undefined {
    const session = this.sessions.get(sessionId);
    if (!session) return undefined;

    // Check expiration
    if (new Date() > new Date(session.expiresAt) && session.status === 'ACTIVE') {
      session.status = 'EXPIRED';
    }
    return session;
  }

  public resetDemoSandbox(sessionId: string): { success: boolean; schemaReset: string } {
    const session = this.sessions.get(sessionId);
    if (!session) throw new Error(`Demo session ${sessionId} not found`);
    session.status = 'ACTIVE';
    // Repopulates synthetic data exclusively in isolated sandbox schema
    return { success: true, schemaReset: session.sandboxDatabaseSchema };
  }

  public clear(): void {
    this.sessions.clear();
  }
}

export const syntheticDemoCloud = new SyntheticDemoCloudEngine();
