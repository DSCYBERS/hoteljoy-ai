// AI HOTEL OS — PHASE 6
// Incident Command Center & NIST SP 800-61 Emergency Runbooks Engine

export type IncidentSeverity = 'SEV1_CRITICAL' | 'SEV2_HIGH' | 'SEV3_MEDIUM' | 'SEV4_LOW';
export type IncidentLifecycleState =
  | 'DETECTED'
  | 'TRIAGED'
  | 'INVESTIGATING'
  | 'MITIGATING'
  | 'MONITORING'
  | 'RESOLVED'
  | 'POSTMORTEM_COMPLETE';

export interface PlatformIncidentRecord {
  id: string;
  title: string;
  severity: IncidentSeverity;
  status: IncidentLifecycleState;
  detectionSource: string;
  assignedTo?: string;
  rootCause?: string;
  mitigationPlan?: string;
  customerImpact?: string;
  timeline: Array<{ timestamp: string; note: string; author: string }>;
  detectedAt: string;
  resolvedAt?: string;
}

export interface IncidentRunbookRecord {
  id: string;
  title: string;
  triggerCondition: string;
  steps: string[];
}

export class IncidentCommandService {
  private static incidents: Map<string, PlatformIncidentRecord> = new Map();
  private static runbooks: Map<string, IncidentRunbookRecord> = new Map();

  static {
    // Seed standard incident runbooks
    const defaultRunbooks: IncidentRunbookRecord[] = [
      {
        id: 'rbk_database_failover',
        title: 'PostgreSQL Primary Node Failover Protocol',
        triggerCondition: 'Primary database heartbeat missed > 30s or replication lag > 60s',
        steps: [
          'Fence unresponsive primary node to prevent split-brain',
          'Promote hot standby node to primary using pg_ctl promote',
          'Verify connection pooler (PgBouncer) routes traffic to new primary',
          'Execute read/write validation test with synthetic reservation',
        ],
      },
      {
        id: 'rbk_ota_outage',
        title: 'OTA Channel Outage & Backlog Isolation Protocol',
        triggerCondition: 'OTA API returns 5xx/429 for > 3 consecutive attempts',
        steps: [
          'Trip circuit breaker to pause outbound ARI requests to affected OTA',
          'Queue inventory delta events in durable PostgreSQL outbox',
          'Verify canonical PMS availability remains authoritative for direct bookings',
          'Execute post-recovery reconciliation desk before resuming live distribution',
        ],
      },
      {
        id: 'rbk_credential_compromise',
        title: 'Emergency Credential Revocation & Session Purge',
        triggerCondition: 'Suspected token leak, unauthorized export, or anomalous admin IP',
        steps: [
          'Immediately revoke all active JWT sessions for compromised account',
          'Rotate OAuth and database service account secrets',
          'Review immutable security audit logs for unauthorized data access',
          'Notify affected property owners and document incident timeline',
        ],
      },
    ];

    for (const rb of defaultRunbooks) {
      this.runbooks.set(rb.id, rb);
    }
  }

  static createIncident(params: {
    title: string;
    severity: IncidentSeverity;
    detectionSource: string;
    customerImpact?: string;
  }): PlatformIncidentRecord {
    const id = `inc_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
    const now = new Date().toISOString();

    const incident: PlatformIncidentRecord = {
      id,
      title: params.title,
      severity: params.severity,
      status: 'DETECTED',
      detectionSource: params.detectionSource,
      customerImpact: params.customerImpact || 'Under active investigation',
      timeline: [{ timestamp: now, note: `Incident detected via ${params.detectionSource}`, author: 'System' }],
      detectedAt: now,
    };

    this.incidents.set(id, incident);
    return incident;
  }

  static transitionIncidentState(incidentId: string, nextState: IncidentLifecycleState, note: string, author: string): PlatformIncidentRecord {
    const inc = this.incidents.get(incidentId);
    if (!inc) throw new Error('Incident not found');

    inc.status = nextState;
    inc.timeline.push({ timestamp: new Date().toISOString(), note, author });

    if (nextState === 'RESOLVED') {
      inc.resolvedAt = new Date().toISOString();
    }
    return inc;
  }

  static assignIncident(incidentId: string, assignedTo: string): PlatformIncidentRecord {
    const inc = this.incidents.get(incidentId);
    if (!inc) throw new Error('Incident not found');

    inc.assignedTo = assignedTo;
    inc.timeline.push({ timestamp: new Date().toISOString(), note: `Incident assigned to ${assignedTo}`, author: 'System' });
    return inc;
  }

  static listIncidents(): PlatformIncidentRecord[] {
    return Array.from(this.incidents.values());
  }

  static listRunbooks(): IncidentRunbookRecord[] {
    return Array.from(this.runbooks.values());
  }

  static reset(): void {
    this.incidents.clear();
  }
}
