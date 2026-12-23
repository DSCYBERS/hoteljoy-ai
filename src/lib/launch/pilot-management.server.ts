// AI HOTEL OS — PHASE 7
// Pilot Hotel Management, Progressive Rollout & Customer Acceptance OS

export type PilotProfile =
  | 'SMALL_INDEPENDENT'
  | 'HOTEL_WITH_RESTAURANT'
  | 'MULTI_PROPERTY_GROUP'
  | 'OTA_CONNECTED_PROPERTY';

export type PilotStage =
  | 'STAGE_A_SHADOW'
  | 'STAGE_B_CONFIG_TRAINING'
  | 'STAGE_C_OPERATIONS'
  | 'STAGE_D_DIRECT_BOOKING'
  | 'STAGE_E_FULL_HOTEL_OS'
  | 'STAGE_F_OTA_ACTIVATION';

export interface PilotPropertyRecord {
  id: string;
  projectId: string;
  propertyId: string;
  hotelName: string;
  profile: PilotProfile;
  currentStage: PilotStage;
  startDate: string;
  targetEndDate: string;
  isAccepted: boolean;
  acceptanceSignoffBy?: string;
  acceptanceSignoffAt?: string;
  notes?: string;
  testExecutions: Array<{
    scenarioId: string;
    title: string;
    isPassed: boolean;
    executedBy: string;
    timestamp: string;
  }>;
}

export class PilotManagementService {
  private static pilots: Map<string, PilotPropertyRecord> = new Map();

  static registerPilot(params: {
    projectId: string;
    propertyId: string;
    hotelName: string;
    profile: PilotProfile;
    startDate: string;
    targetEndDate: string;
  }): PilotPropertyRecord {
    const id = `pilot_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
    const record: PilotPropertyRecord = {
      id,
      projectId: params.projectId,
      propertyId: params.propertyId,
      hotelName: params.hotelName,
      profile: params.profile,
      currentStage: 'STAGE_A_SHADOW',
      startDate: params.startDate,
      targetEndDate: params.targetEndDate,
      isAccepted: false,
      testExecutions: [],
    };
    this.pilots.set(id, record);
    return record;
  }

  static advanceStage(pilotId: string, nextStage: PilotStage): PilotPropertyRecord {
    const p = this.pilots.get(pilotId);
    if (!p) throw new Error('Pilot record not found');
    p.currentStage = nextStage;
    return p;
  }

  static recordTestExecution(params: {
    pilotId: string;
    scenarioId: string;
    title: string;
    isPassed: boolean;
    executedBy: string;
  }): void {
    const p = this.pilots.get(params.pilotId);
    if (!p) throw new Error('Pilot record not found');

    p.testExecutions.push({
      scenarioId: params.scenarioId,
      title: params.title,
      isPassed: params.isPassed,
      executedBy: params.executedBy,
      timestamp: new Date().toISOString(),
    });
  }

  /**
   * Formal Customer Acceptance Sign-off (UAT Sign-off).
   */
  static signCustomerAcceptance(pilotId: string, signedBy: string, notes?: string): PilotPropertyRecord {
    const p = this.pilots.get(pilotId);
    if (!p) throw new Error('Pilot record not found');

    p.isAccepted = true;
    p.acceptanceSignoffBy = signedBy;
    p.acceptanceSignoffAt = new Date().toISOString();
    if (notes) p.notes = notes;
    return p;
  }

  static getPilot(pilotId: string): PilotPropertyRecord | undefined {
    return this.pilots.get(pilotId);
  }

  static listPilots(propertyId?: string): PilotPropertyRecord[] {
    const all = Array.from(this.pilots.values());
    if (propertyId) return all.filter((p) => p.propertyId === propertyId);
    return all;
  }

  static reset(): void {
    this.pilots.clear();
  }
}
