/**
 * Phase 16 V2: Causal Incident Correlation & Incident Command Automation
 * Governs multi-property correlation, commander assignment, redaction, and business reconciliation gates.
 */

export type CausalClassification = 'CORRELATED' | 'SUSPECTED_COMMON_CAUSE' | 'VERIFIED_COMMON_CAUSE';

export interface IncidentRecord {
  id: string;
  incidentNumber: string;
  title: string;
  severity: 'SEV1_CRITICAL' | 'SEV2_MAJOR' | 'SEV3_STANDARD';
  affectedProperties: string[];
  commanderId?: string;
  technicalLeadId?: string;
  isTechnicalRecovered: boolean;
  isBusinessReconciled: boolean;
  status: 'INVESTIGATING' | 'MITIGATING' | 'RECOVERED' | 'CLOSED';
  correlatedIncidents: Array<{ incidentId: string; classification: CausalClassification; commonDependency?: string }>;
  customerCommunications: Array<{ message: string; redactedPii: boolean; timestamp: string }>;
  createdAt: string;
  updatedAt: string;
}

class IncidentCommandAutomationEngine {
  private incidents = new Map<string, IncidentRecord>();
  private counter = 2000;

  public createIncident(params: {
    title: string;
    severity: 'SEV1_CRITICAL' | 'SEV2_MAJOR' | 'SEV3_STANDARD';
    affectedProperties: string[];
  }): IncidentRecord {
    this.counter += 1;
    const id = `inc_${Math.random().toString(36).substring(2, 11)}`;
    const nowIso = new Date().toISOString();

    const incident: IncidentRecord = {
      id,
      incidentNumber: `INC-${nowIso.slice(0, 10).replace(/-/g, '')}-${this.counter}`,
      title: params.title,
      severity: params.severity,
      affectedProperties: params.affectedProperties,
      isTechnicalRecovered: false,
      isBusinessReconciled: false,
      status: 'INVESTIGATING',
      correlatedIncidents: [],
      customerCommunications: [],
      createdAt: nowIso,
      updatedAt: nowIso,
    };

    this.incidents.set(id, incident);
    return incident;
  }

  public correlateIncidents(params: {
    incidentId: string;
    otherIncidentId: string;
    classification: CausalClassification;
    commonDependency?: string;
  }): IncidentRecord {
    const inc = this.incidents.get(params.incidentId);
    if (!inc) {
      throw new Error(`Incident ${params.incidentId} not found`);
    }

    inc.correlatedIncidents.push({
      incidentId: params.otherIncidentId,
      classification: params.classification,
      commonDependency: params.commonDependency,
    });
    inc.updatedAt = new Date().toISOString();
    return inc;
  }

  public assignCommander(incidentId: string, commanderId: string): IncidentRecord {
    const inc = this.incidents.get(incidentId);
    if (!inc) {
      throw new Error(`Incident ${incidentId} not found`);
    }
    inc.commanderId = commanderId;
    inc.updatedAt = new Date().toISOString();
    return inc;
  }

  public publishCustomerCommunication(incidentId: string, message: string): string {
    const inc = this.incidents.get(incidentId);
    if (!inc) {
      throw new Error(`Incident ${incidentId} not found`);
    }

    // Auto-redact any guest email or phone patterns
    const sanitized = message
      .replace(/[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/g, '[REDACTED_EMAIL]')
      .replace(/\b\d{3}[-.]?\d{3}[-.]?\d{4}\b/g, '[REDACTED_PHONE]');

    inc.customerCommunications.push({
      message: sanitized,
      redactedPii: true,
      timestamp: new Date().toISOString(),
    });
    inc.updatedAt = new Date().toISOString();
    return sanitized;
  }

  public markTechnicalRecovery(incidentId: string): IncidentRecord {
    const inc = this.incidents.get(incidentId);
    if (!inc) {
      throw new Error(`Incident ${incidentId} not found`);
    }
    inc.isTechnicalRecovered = true;
    inc.status = 'RECOVERED';
    inc.updatedAt = new Date().toISOString();
    return inc;
  }

  public markBusinessReconciled(incidentId: string): IncidentRecord {
    const inc = this.incidents.get(incidentId);
    if (!inc) {
      throw new Error(`Incident ${incidentId} not found`);
    }
    inc.isBusinessReconciled = true;
    inc.updatedAt = new Date().toISOString();
    return inc;
  }

  public closeIncident(incidentId: string): IncidentRecord {
    const inc = this.incidents.get(incidentId);
    if (!inc) {
      throw new Error(`Incident ${incidentId} not found`);
    }

    // Strict Gate: Incident cannot close with required unreconciled critical effects
    if (!inc.isBusinessReconciled) {
      throw new Error(
        `Incident Closure Blocked: Cannot close ${inc.incidentNumber} while business transaction reconciliation remains incomplete!`
      );
    }

    inc.status = 'CLOSED';
    inc.updatedAt = new Date().toISOString();
    return inc;
  }

  public getIncident(incidentId: string): IncidentRecord | null {
    return this.incidents.get(incidentId) || null;
  }

  public reset(): void {
    this.incidents.clear();
    this.counter = 2000;
  }
}

export const incidentCommandAutomationEngine = new IncidentCommandAutomationEngine();
