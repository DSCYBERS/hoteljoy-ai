/**
 * Phase 14: Canonical Data Fabric & Source Ingestion Engine
 * Handles ingestion runs, checkpoints, cursor recovery, checksum validation, and analytical snapshot aggregation.
 */

export interface IngestionJob {
  id: string;
  tenantId: string;
  datasetId: string;
  sourceSystemCode: string;
  watermarkStart: string;
  watermarkEnd: string;
  recordsIngested: number;
  recordsRejected: number;
  checksum: string;
  status: 'PENDING' | 'IN_PROGRESS' | 'COMPLETED' | 'FAILED';
  startedAt: string;
  completedAt?: string;
  errorMessage?: string;
}

export interface AnalyticalSnapshot {
  id: string;
  tenantId: string;
  propertyId: string;
  businessDate: string; // YYYY-MM-DD
  roomsAvailable: number;
  roomsSold: number;
  roomsOutOfOrder: number;
  totalRevenueMinorUnits: number; // in cents/paise
  roomRevenueMinorUnits: number;
  fnbRevenueMinorUnits: number;
  otherRevenueMinorUnits: number;
  grossOperatingProfitMinorUnits: number; // GOP
  laborCostMinorUnits: number;
  energyKwh: number;
  guestSatisfactionScore: number; // 0 - 100
  otaCommissionMinorUnits: number;
  overtimeHours: number;
  updatedAt: string;
}

export class DataFabricService {
  private jobs: Map<string, IngestionJob> = new Map();
  private checkpoints: Map<string, string> = new Map(); // key: tenantId:datasetId -> watermark
  private snapshots: Map<string, AnalyticalSnapshot> = new Map(); // key: tenantId:propertyId:date -> snapshot

  public reset(): void {
    this.jobs.clear();
    this.checkpoints.clear();
    this.snapshots.clear();
  }

  public createIngestionJob(params: {
    id: string;
    tenantId: string;
    datasetId: string;
    sourceSystemCode: string;
    watermarkStart: string;
    watermarkEnd: string;
  }): IngestionJob {
    const job: IngestionJob = {
      id: params.id,
      tenantId: params.tenantId,
      datasetId: params.datasetId,
      sourceSystemCode: params.sourceSystemCode,
      watermarkStart: params.watermarkStart,
      watermarkEnd: params.watermarkEnd,
      recordsIngested: 0,
      recordsRejected: 0,
      checksum: '',
      status: 'PENDING',
      startedAt: new Date().toISOString(),
    };
    this.jobs.set(params.id, job);
    return job;
  }

  public processBatch(params: {
    jobId: string;
    recordsIngested: number;
    recordsRejected: number;
    checksum: string;
    status: 'COMPLETED' | 'FAILED' | 'IN_PROGRESS';
    errorMessage?: string;
  }): IngestionJob {
    const job = this.jobs.get(params.jobId);
    if (!job) {
      throw new Error(`Ingestion job ${params.jobId} not found`);
    }

    job.recordsIngested = params.recordsIngested;
    job.recordsRejected = params.recordsRejected;
    job.checksum = params.checksum;
    job.status = params.status;
    job.errorMessage = params.errorMessage;

    if (params.status === 'COMPLETED') {
      job.completedAt = new Date().toISOString();
      // Advance checkpoint
      const checkpointKey = `${job.tenantId}:${job.datasetId}`;
      this.checkpoints.set(checkpointKey, job.watermarkEnd);
    }

    return job;
  }

  public getCheckpoint(tenantId: string, datasetId: string): string | undefined {
    return this.checkpoints.get(`${tenantId}:${datasetId}`);
  }

  public getJob(id: string): IngestionJob | undefined {
    return this.jobs.get(id);
  }

  public listJobs(tenantId: string): IngestionJob[] {
    return Array.from(this.jobs.values()).filter((j) => j.tenantId === tenantId);
  }

  public recordAnalyticalSnapshot(snapshot: AnalyticalSnapshot): AnalyticalSnapshot {
    const key = `${snapshot.tenantId}:${snapshot.propertyId}:${snapshot.businessDate}`;
    this.snapshots.set(key, { ...snapshot, updatedAt: new Date().toISOString() });
    return snapshot;
  }

  public getAnalyticalSnapshot(
    tenantId: string,
    propertyId: string,
    businessDate: string
  ): AnalyticalSnapshot | undefined {
    return this.snapshots.get(`${tenantId}:${propertyId}:${businessDate}`);
  }

  public listSnapshots(
    tenantId: string,
    propertyId?: string,
    startDate?: string,
    endDate?: string
  ): AnalyticalSnapshot[] {
    return Array.from(this.snapshots.values()).filter((s) => {
      if (s.tenantId !== tenantId) return false;
      if (propertyId && s.propertyId !== propertyId) return false;
      if (startDate && s.businessDate < startDate) return false;
      if (endDate && s.businessDate > endDate) return false;
      return true;
    });
  }
}

export const dataFabricService = new DataFabricService();
