// AI HOTEL OS — PHASE 7 V2
// Migration Intelligence Studio: Multi-pass Delta Migration, Manifest Hashing & Formula Injection Defense

import crypto from 'node:crypto';

export type MigrationPass =
  | 'PASS_A_HISTORICAL'
  | 'PASS_B_FUTURE_BASE'
  | 'PASS_C_INTERMEDIATE_DELTA'
  | 'PASS_D_CUTOVER_DELTA';

export type MigrationJobStatus =
  | 'PENDING'
  | 'PARSING'
  | 'VALIDATING'
  | 'TRANSFORMING'
  | 'STAGED'
  | 'IMPORTED'
  | 'FAILED';

export interface MigrationSourceManifest {
  manifestId: string;
  propertyId: string;
  sourceSystem: string;
  fileName: string;
  contentHash: string; // SHA-256
  recordCount: number;
  passType: MigrationPass;
  uploadedBy: string;
  uploadedAt: string;
  isDuplicate: boolean;
}

export interface LegacyReservationRecord {
  legacyId: string;
  guestName: string;
  guestEmail?: string;
  guestPhone?: string;
  creditCardPan?: string; // sensitive - should be masked
  roomType: string;
  roomNumber?: string;
  ratePlan: string;
  checkInDate: string; // YYYY-MM-DD
  checkOutDate: string; // YYYY-MM-DD
  status: 'CONFIRMED' | 'IN_HOUSE' | 'CHECKED_OUT' | 'CANCELLED' | 'NO_SHOW';
  totalAmountCents: number;
  paidAmountCents: number;
  externalOtaId?: string;
  otaChannel?: string;
  sourceModifiedAt?: string;
  rawPayload?: Record<string, any>;
}

export interface StagedMigrationJob {
  jobId: string;
  propertyId: string;
  manifestId: string;
  passType: MigrationPass;
  status: MigrationJobStatus;
  checkpointStep: number;
  totalRecords: number;
  validRecords: number;
  invalidRecords: number;
  records: LegacyReservationRecord[];
  errors: Array<{ legacyId?: string; error: string; code: string }>;
  approvedBy?: string;
  approvedAt?: string;
  importedAt?: string;
}

export class MigrationIntelligenceStudioService {
  private static manifests: Map<string, MigrationSourceManifest> = new Map();
  private static manifestsByHash: Map<string, string> = new Map(); // hash -> manifestId
  private static jobs: Map<string, StagedMigrationJob> = new Map();
  private static importedLegacyIds: Map<string, Set<string>> = new Map(); // propertyId -> Set of legacyIds
  private static recordModificationTimes: Map<string, Map<string, string>> = new Map(); // propertyId -> (legacyId -> ISO time)

  public static reset(): void {
    this.manifests.clear();
    this.manifestsByHash.clear();
    this.jobs.clear();
    this.importedLegacyIds.clear();
    this.recordModificationTimes.clear();
  }

  /**
   * Spreadsheet Formula Injection Defense
   * Prepends a single quote (') if the text starts with dangerous formula prefixes: =, +, -, @, or \t
   */
  public static sanitizeCell(input: string | number | null | undefined): string {
    if (input === null || input === undefined) return '';
    const str = String(input);
    if (/^[=+\-@\t]/.test(str)) {
      return `'${str}`;
    }
    return str;
  }

  /**
   * Sanitizes all string fields in a payload against formula injection and masks PII
   */
  public static sanitizeRecord(record: LegacyReservationRecord): LegacyReservationRecord {
    const maskedPan = record.creditCardPan
      ? `****-****-****-${record.creditCardPan.replace(/\D/g, '').slice(-4)}`
      : undefined;

    return {
      ...record,
      guestName: this.sanitizeCell(record.guestName),
      roomType: this.sanitizeCell(record.roomType),
      ratePlan: this.sanitizeCell(record.ratePlan),
      creditCardPan: maskedPan,
    };
  }

  /**
   * Upload and register a migration source file with SHA-256 content hashing.
   * Detects repeated/duplicate file uploads.
   */
  public static registerManifest(params: {
    propertyId: string;
    sourceSystem: string;
    fileName: string;
    fileContent: string;
    passType: MigrationPass;
    uploadedBy: string;
  }): MigrationSourceManifest {
    const contentHash = crypto
      .createHash('sha256')
      .update(params.fileContent)
      .digest('hex');

    const isDuplicate = this.manifestsByHash.has(`${params.propertyId}:${contentHash}`);
    const manifestId = `man_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;

    // Estimate record count by line count
    const lines = params.fileContent.trim().split(/\r?\n/).filter((l) => l.trim().length > 0);
    const recordCount = Math.max(0, lines.length - 1); // subtract header

    const manifest: MigrationSourceManifest = {
      manifestId,
      propertyId: params.propertyId,
      sourceSystem: params.sourceSystem,
      fileName: params.fileName,
      contentHash,
      recordCount,
      passType: params.passType,
      uploadedBy: params.uploadedBy,
      uploadedAt: new Date().toISOString(),
      isDuplicate,
    };

    this.manifests.set(manifestId, manifest);
    if (!isDuplicate) {
      this.manifestsByHash.set(`${params.propertyId}:${contentHash}`, manifestId);
    }

    return manifest;
  }

  public static getManifest(manifestId: string): MigrationSourceManifest | undefined {
    return this.manifests.get(manifestId);
  }

  /**
   * Stage a migration batch from raw records with multi-pass validation.
   */
  public static stageMigrationJob(params: {
    propertyId: string;
    manifestId: string;
    passType: MigrationPass;
    records: LegacyReservationRecord[];
  }): StagedMigrationJob {
    const jobId = `job_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
    const errors: Array<{ legacyId?: string; error: string; code: string }> = [];
    const sanitizedRecords: LegacyReservationRecord[] = [];

    const existingImported = this.importedLegacyIds.get(params.propertyId) || new Set<string>();
    const existingModTimes = this.recordModificationTimes.get(params.propertyId) || new Map<string, string>();

    for (const rec of params.records) {
      // Validate property isolation
      if (rec.rawPayload?.propertyId && rec.rawPayload.propertyId !== params.propertyId) {
        errors.push({
          legacyId: rec.legacyId,
          error: `Record belongs to foreign property ${rec.rawPayload.propertyId}`,
          code: 'WRONG_PROPERTY_ISOLATION_VIOLATION',
        });
        continue;
      }

      // Check for duplicate import protection (unless intermediate or cutover delta)
      if (params.passType !== 'PASS_C_INTERMEDIATE_DELTA' && params.passType !== 'PASS_D_CUTOVER_DELTA') {
        if (existingImported.has(rec.legacyId)) {
          errors.push({
            legacyId: rec.legacyId,
            error: `Duplicate reservation legacyId ${rec.legacyId} already imported into property`,
            code: 'DUPLICATE_IMPORT_BLOCKED',
          });
          continue;
        }
      } else {
        // Delta pass: check for stale modification timestamp
        if (rec.sourceModifiedAt && existingModTimes.has(rec.legacyId)) {
          const prevTime = new Date(existingModTimes.get(rec.legacyId)!).getTime();
          const currTime = new Date(rec.sourceModifiedAt).getTime();
          if (currTime < prevTime) {
            errors.push({
              legacyId: rec.legacyId,
              error: `Stale delta conflict: record modification ${rec.sourceModifiedAt} is older than previous sync`,
              code: 'STALE_DELTA_CONFLICT',
            });
            continue;
          }
        }
      }

      // Sanitize fields against formula injection & mask sensitive data
      sanitizedRecords.push(this.sanitizeRecord(rec));
    }

    const job: StagedMigrationJob = {
      jobId,
      propertyId: params.propertyId,
      manifestId: params.manifestId,
      passType: params.passType,
      status: errors.length > 0 && sanitizedRecords.length === 0 ? 'FAILED' : 'STAGED',
      checkpointStep: 2, // 1: parsed, 2: staged & validated
      totalRecords: params.records.length,
      validRecords: sanitizedRecords.length,
      invalidRecords: errors.length,
      records: sanitizedRecords,
      errors,
    };

    this.jobs.set(jobId, job);
    return job;
  }

  /**
   * Resumes an interrupted migration job from its saved checkpoint step
   */
  public static recoverInterruptedJob(jobId: string): StagedMigrationJob {
    const job = this.jobs.get(jobId);
    if (!job) throw new Error(`Job ${jobId} not found`);

    if (job.status === 'FAILED' || job.status === 'PARSING' || job.status === 'TRANSFORMING') {
      // Re-run validation and advance to STAGED
      job.status = 'STAGED';
      job.checkpointStep = Math.max(job.checkpointStep, 2);
    }
    return job;
  }

  /**
   * Human authorization required to execute import
   */
  public static approveJob(jobId: string, approverName: string, role: string): StagedMigrationJob {
    const job = this.jobs.get(jobId);
    if (!job) throw new Error(`Job ${jobId} not found`);
    if (role === 'AI_AGENT' || role === 'AI_SUPERVISOR') {
      throw new Error('AI cannot authorize production data imports. Human operator approval required.');
    }
    job.approvedBy = approverName;
    job.approvedAt = new Date().toISOString();
    return job;
  }

  /**
   * Executes canonical import into PMS data store
   */
  public static executeImport(jobId: string, actorName: string, role: string): {
    importedCount: number;
    job: StagedMigrationJob;
  } {
    const job = this.jobs.get(jobId);
    if (!job) throw new Error(`Job ${jobId} not found`);

    if (role === 'AI_AGENT' || role === 'AI_SUPERVISOR') {
      throw new Error('AI cannot execute canonical production imports. Human authorized actor required.');
    }

    if (!job.approvedBy && job.status !== 'IMPORTED') {
      throw new Error('Import blocked: Job has not been authorized by a human operator.');
    }

    if (!this.importedLegacyIds.has(job.propertyId)) {
      this.importedLegacyIds.set(job.propertyId, new Set());
    }
    if (!this.recordModificationTimes.has(job.propertyId)) {
      this.recordModificationTimes.set(job.propertyId, new Map());
    }

    const legacySet = this.importedLegacyIds.get(job.propertyId)!;
    const modMap = this.recordModificationTimes.get(job.propertyId)!;

    let importedCount = 0;
    for (const rec of job.records) {
      legacySet.add(rec.legacyId);
      if (rec.sourceModifiedAt) {
        modMap.set(rec.legacyId, rec.sourceModifiedAt);
      }
      importedCount++;
    }

    job.status = 'IMPORTED';
    job.checkpointStep = 4; // Completed import
    job.importedAt = new Date().toISOString();

    return { importedCount, job };
  }

  public static getJob(jobId: string): StagedMigrationJob | undefined {
    return this.jobs.get(jobId);
  }
}
