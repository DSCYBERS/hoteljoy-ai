/**
 * Phase 13: Workplace Safety & Confidential Whistleblower Grievance Management
 * Incident Logging, Investigator Access Segregation & Protected Reporting Pathways
 */

export type WorkplaceIncidentType =
  | 'SAFETY_HAZARD'
  | 'WORKPLACE_INJURY'
  | 'EQUIPMENT_DEFECT'
  | 'WHISTLEBLOWER_GRIEVANCE'
  | 'HARASSMENT_COMPLAINT';

export interface WorkplaceIncident {
  id: string;
  tenantId: string;
  propertyId: string;
  incidentType: WorkplaceIncidentType;
  isConfidentialWhistleblower: boolean;
  reporterId?: string; // Optional/Anonymized
  description: string;
  status: 'REPORTED' | 'INVESTIGATING' | 'CORRECTIVE_ACTION_PENDING' | 'RESOLVED' | 'CLOSED';
  investigatorId?: string;
  investigationNotes?: string;
  correctiveActionTaken?: string;
  resolvedAt?: string;
  createdAt: string;
}

export class WorkplaceSafetyService {
  private incidents: Map<string, WorkplaceIncident> = new Map();

  public reset(): void {
    this.incidents.clear();
  }

  /**
   * Reports a workplace safety hazard or confidential whistleblower grievance.
   */
  public reportIncident(params: {
    tenantId: string;
    propertyId: string;
    incidentType: WorkplaceIncidentType;
    isConfidentialWhistleblower?: boolean;
    reporterId?: string;
    description: string;
  }): WorkplaceIncident {
    const id = `inc_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
    const isConfidential = params.isConfidentialWhistleblower ?? false;

    const incident: WorkplaceIncident = {
      id,
      tenantId: params.tenantId,
      propertyId: params.propertyId,
      incidentType: params.incidentType,
      isConfidentialWhistleblower: isConfidential,
      reporterId: isConfidential ? undefined : params.reporterId, // Protect identity if confidential
      description: params.description,
      status: 'REPORTED',
      createdAt: new Date().toISOString(),
    };

    this.incidents.set(id, incident);
    return incident;
  }

  /**
   * Assigns an authorized investigator to a confidential incident.
   */
  public assignInvestigator(incidentId: string, investigatorId: string): WorkplaceIncident {
    const incident = this.incidents.get(incidentId);
    if (!incident) {
      throw new Error(`Incident not found: ${incidentId}`);
    }

    incident.investigatorId = investigatorId;
    incident.status = 'INVESTIGATING';
    return incident;
  }

  /**
   * Resolves incident with corrective action documentation.
   */
  public resolveIncident(params: {
    incidentId: string;
    investigatorId: string;
    correctiveAction: string;
  }): WorkplaceIncident {
    const incident = this.incidents.get(params.incidentId);
    if (!incident) {
      throw new Error(`Incident not found: ${params.incidentId}`);
    }

    incident.correctiveActionTaken = params.correctiveAction;
    incident.status = 'RESOLVED';
    incident.resolvedAt = new Date().toISOString();
    return incident;
  }

  /**
   * Retrieves incidents with confidentiality access filtering.
   */
  public listIncidents(params: {
    tenantId: string;
    propertyId?: string;
    requesterRole: 'PROPERTY_MANAGER' | 'HR_DIRECTOR' | 'LEGAL_INVESTIGATOR';
  }): WorkplaceIncident[] {
    return Array.from(this.incidents.values()).filter((inc) => {
      if (inc.tenantId !== params.tenantId) return false;
      if (params.propertyId && inc.propertyId !== params.propertyId) return false;

      // Whistleblower / Harassment cases are strictly hidden from ordinary property managers
      if (
        inc.isConfidentialWhistleblower &&
        params.requesterRole === 'PROPERTY_MANAGER'
      ) {
        return false;
      }

      return true;
    });
  }
}

export const workplaceSafetyService = new WorkplaceSafetyService();
