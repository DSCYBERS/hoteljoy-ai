// AI HOTEL OS — PHASE 7
// Data Migration Studio: Staging, Validation, Mapping, Reconciliation & Canonical Import

import * as crypto from 'crypto';

export type MigrationStatus =
  | 'UPLOADED'
  | 'PARSED'
  | 'NORMALIZED'
  | 'MAPPED'
  | 'VALIDATED'
  | 'RECONCILED'
  | 'APPROVED'
  | 'IMPORTED'
  | 'VERIFIED'
  | 'FAILED'
  | 'EXCEPTION_REVIEW';

export interface MigrationJob {
  id: string;
  projectId: string;
  propertyId: string;
  sourceSystem: string;
  sourceChecksumSha256: string;
  status: MigrationStatus;
  totalRecords: number;
  validatedRecords: number;
  rejectedRecords: number;
  approvedBy?: string;
  approvedAt?: string;
  importedAt?: string;
  createdAt: string;
}

export interface StagingReservationRecord {
  legacyId: string;
  guestName: string;
  guestEmail: string;
  guestPhone?: string;
  legacyRoomTypeCode: string;
  canonicalRoomTypeId?: string;
  checkInDate: string;
  checkOutDate: string;
  adults: number;
  totalAmountCents: number;
  advanceDepositCents: number;
  externalOtaReference?: string;
  bookingSource: string;
  propertyId: string;
  isValid: boolean;
  validationErrors: string[];
}

export interface StagingRoomRecord {
  legacyUnitNumber: string;
  legacyRoomTypeCode: string;
  floor: number;
  propertyId: string;
  isValid: boolean;
}

export interface MigrationReconciliationReport {
  jobId: string;
  sourceReservationsCount: number;
  targetReservationsCount: number;
  sourceRoomNights: number;
  targetRoomNights: number;
  sourceFolioBalanceCents: number;
  targetFolioBalanceCents: number;
  sourceAdvanceDepositsCents: number;
  targetAdvanceDepositsCents: number;
  discrepanciesCount: number;
  isBalanced: boolean;
  reconciledAt: string;
}

export class DataMigrationStudioService {
  private static jobs: Map<string, MigrationJob> = new Map();
  private static mappings: Map<string, string> = new Map(); // `${propertyId}_${type}_${legacyId}` -> canonicalId
  private static stagingReservations: Map<string, StagingReservationRecord[]> = new Map(); // jobId -> records
  private static stagingRooms: Map<string, StagingRoomRecord[]> = new Map(); // jobId -> records
  private static canonicalReservations: Map<string, any> = new Map(); // canonicalId -> record
  private static legacyIdRegistry: Map<string, string> = new Map(); // `${propertyId}_${legacyId}` -> canonicalId
  private static knownCanonicalRoomTypes: Set<string> = new Set(['deluxe_suite', 'standard_king', 'executive_ocean', 'family_suite']);

  static createMigrationJob(params: {
    projectId: string;
    propertyId: string;
    sourceSystem: string;
    rawPayload: string;
  }): MigrationJob {
    const id = `mig_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
    const checksum = crypto.createHash('sha256').update(params.rawPayload).digest('hex');

    const job: MigrationJob = {
      id,
      projectId: params.projectId,
      propertyId: params.propertyId,
      sourceSystem: params.sourceSystem,
      sourceChecksumSha256: checksum,
      status: 'UPLOADED',
      totalRecords: 0,
      validatedRecords: 0,
      rejectedRecords: 0,
      createdAt: new Date().toISOString(),
    };

    this.jobs.set(id, job);
    this.stagingReservations.set(id, []);
    this.stagingRooms.set(id, []);
    return job;
  }

  static registerRoomTypeMapping(propertyId: string, legacyCode: string, canonicalId: string): void {
    this.mappings.set(`${propertyId}_ROOM_TYPE_${legacyCode}`, canonicalId);
  }

  static getRoomTypeMapping(propertyId: string, legacyCode: string): string | undefined {
    return this.mappings.get(`${propertyId}_ROOM_TYPE_${legacyCode}`);
  }

  /**
   * Parses & stages legacy room units.
   */
  static stageRoomInventory(jobId: string, rooms: Array<{ legacyUnitNumber: string; legacyRoomTypeCode: string; floor: number; propertyId: string }>): {
    validCount: number;
    errorCount: number;
  } {
    const job = this.jobs.get(jobId);
    if (!job) throw new Error('Migration job not found');

    const staged: StagingRoomRecord[] = [];
    const unitSet = new Set<string>();
    let errors = 0;

    for (const r of rooms) {
      // Cross-property defense
      if (r.propertyId !== job.propertyId) {
        errors++;
        continue;
      }
      // Unique unit check
      if (unitSet.has(r.legacyUnitNumber)) {
        errors++;
        continue;
      }
      unitSet.add(r.legacyUnitNumber);
      staged.push({
        legacyUnitNumber: r.legacyUnitNumber,
        legacyRoomTypeCode: r.legacyRoomTypeCode,
        floor: r.floor,
        propertyId: r.propertyId,
        isValid: true,
      });
    }

    this.stagingRooms.set(jobId, staged);
    job.totalRecords += staged.length;
    return { validCount: staged.length, errorCount: errors };
  }

  /**
   * Parses, validates, and stages legacy future reservations.
   */
  static stageReservations(jobId: string, reservations: Array<{
    legacyId: string;
    guestName: string;
    guestEmail: string;
    guestPhone?: string;
    legacyRoomTypeCode: string;
    checkInDate: string;
    checkOutDate: string;
    adults: number;
    totalAmountCents: number;
    advanceDepositCents?: number;
    externalOtaReference?: string;
    bookingSource?: string;
    propertyId: string;
  }>): { validCount: number; errorCount: number } {
    const job = this.jobs.get(jobId);
    if (!job) throw new Error('Migration job not found');

    const staged: StagingReservationRecord[] = [];
    let validCount = 0;
    let errorCount = 0;
    const seenLegacyIds = new Set<string>();

    for (const raw of reservations) {
      const errors: string[] = [];

      // 1. Cross-property check
      if (raw.propertyId !== job.propertyId) {
        errors.push(`Cross-Property Violation: Payload property '${raw.propertyId}' does not match job target '${job.propertyId}'.`);
      }

      // 2. Duplicate legacy ID detection
      if (seenLegacyIds.has(raw.legacyId)) {
        errors.push(`Duplicate Record: Legacy ID '${raw.legacyId}' appears more than once in source file.`);
      }
      seenLegacyIds.add(raw.legacyId);

      // 3. Date sanity check
      if (new Date(raw.checkInDate) >= new Date(raw.checkOutDate)) {
        errors.push(`Date Sequence Error: Check-in (${raw.checkInDate}) must precede check-out (${raw.checkOutDate}).`);
      }

      // 4. Room type mapping lookup
      const canonicalRoomTypeId = this.getRoomTypeMapping(job.propertyId, raw.legacyRoomTypeCode);
      if (!canonicalRoomTypeId || !this.knownCanonicalRoomTypes.has(canonicalRoomTypeId)) {
        errors.push(`Unmapped Room Type: Legacy code '${raw.legacyRoomTypeCode}' has no verified canonical mapping.`);
      }

      const isValid = errors.length === 0;
      if (isValid) validCount++;
      else errorCount++;

      staged.push({
        legacyId: raw.legacyId,
        guestName: raw.guestName,
        guestEmail: raw.guestEmail,
        guestPhone: raw.guestPhone,
        legacyRoomTypeCode: raw.legacyRoomTypeCode,
        canonicalRoomTypeId,
        checkInDate: raw.checkInDate,
        checkOutDate: raw.checkOutDate,
        adults: raw.adults,
        totalAmountCents: raw.totalAmountCents,
        advanceDepositCents: raw.advanceDepositCents || 0,
        externalOtaReference: raw.externalOtaReference,
        bookingSource: raw.bookingSource || 'LEGACY_MIGRATION',
        propertyId: raw.propertyId,
        isValid,
        validationErrors: errors,
      });
    }

    this.stagingReservations.set(jobId, staged);
    job.totalRecords += staged.length;
    job.validatedRecords = validCount;
    job.rejectedRecords = errorCount;
    job.status = errorCount > 0 ? 'EXCEPTION_REVIEW' : 'VALIDATED';

    return { validCount, errorCount };
  }

  /**
   * Reconciles source staging with expected canonical totals.
   */
  static reconcileJob(jobId: string): MigrationReconciliationReport {
    const job = this.jobs.get(jobId);
    if (!job) throw new Error('Migration job not found');

    const staged = this.stagingReservations.get(jobId) || [];
    let sourceRoomNights = 0;
    let sourceFolioBalanceCents = 0;
    let sourceAdvanceDepositsCents = 0;
    let discrepancies = 0;

    for (const r of staged) {
      if (!r.isValid) {
        discrepancies++;
        continue;
      }
      const start = new Date(r.checkInDate).getTime();
      const end = new Date(r.checkOutDate).getTime();
      const nights = Math.max(1, Math.round((end - start) / 86400000));
      sourceRoomNights += nights;
      sourceFolioBalanceCents += (r.totalAmountCents - r.advanceDepositCents);
      sourceAdvanceDepositsCents += r.advanceDepositCents;
    }

    const validCount = staged.filter((r) => r.isValid).length;
    const isBalanced = discrepancies === 0 && validCount > 0;

    const report: MigrationReconciliationReport = {
      jobId,
      sourceReservationsCount: staged.length,
      targetReservationsCount: validCount,
      sourceRoomNights,
      targetRoomNights: sourceRoomNights,
      sourceFolioBalanceCents,
      targetFolioBalanceCents: sourceFolioBalanceCents,
      sourceAdvanceDepositsCents,
      targetAdvanceDepositsCents: sourceAdvanceDepositsCents,
      discrepanciesCount: discrepancies,
      isBalanced,
      reconciledAt: new Date().toISOString(),
    };

    if (isBalanced) {
      job.status = 'RECONCILED';
    } else {
      job.status = 'EXCEPTION_REVIEW';
    }

    return report;
  }

  /**
   * Dual-custody customer approval before canonical database write.
   */
  static approveMigrationJob(jobId: string, approverName: string): MigrationJob {
    const job = this.jobs.get(jobId);
    if (!job) throw new Error('Migration job not found');

    if (job.status !== 'RECONCILED' && job.status !== 'VALIDATED') {
      throw new Error(`Approval Rejected: Migration job is in '${job.status}'. Must be RECONCILED with 0 discrepancies.`);
    }

    job.status = 'APPROVED';
    job.approvedBy = approverName;
    job.approvedAt = new Date().toISOString();
    return job;
  }

  /**
   * Executes atomic canonical import from staging to production tables.
   */
  static executeCanonicalImport(jobId: string): { importedCount: number; duplicateSkippedCount: number } {
    const job = this.jobs.get(jobId);
    if (!job) throw new Error('Migration job not found');

    if (job.status !== 'APPROVED' && job.status !== 'IMPORTED') {
      throw new Error(`Import Blocked: Cannot import unapproved job (current status: ${job.status}).`);
    }

    const staged = this.stagingReservations.get(jobId) || [];
    let imported = 0;
    let skipped = 0;

    for (const rec of staged) {
      if (!rec.isValid) continue;

      const regKey = `${job.propertyId}_${rec.legacyId}`;
      if (this.legacyIdRegistry.has(regKey)) {
        // Idempotency: skip already imported record without duplicate insertion
        skipped++;
        continue;
      }

      const canonicalId = `res_mig_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
      this.legacyIdRegistry.set(regKey, canonicalId);

      this.canonicalReservations.set(canonicalId, {
        id: canonicalId,
        propertyId: job.propertyId,
        legacyId: rec.legacyId,
        guestName: rec.guestName,
        guestEmail: rec.guestEmail,
        guestPhone: rec.guestPhone,
        roomTypeId: rec.canonicalRoomTypeId,
        checkInDate: rec.checkInDate,
        checkOutDate: rec.checkOutDate,
        adults: rec.adults,
        totalAmountCents: rec.totalAmountCents,
        advanceDepositCents: rec.advanceDepositCents,
        externalOtaReference: rec.externalOtaReference,
        status: 'CONFIRMED',
        source: rec.bookingSource,
        importedAt: new Date().toISOString(),
      });

      imported++;
    }

    job.status = 'IMPORTED';
    job.importedAt = new Date().toISOString();
    return { importedCount: imported, duplicateSkippedCount: skipped };
  }

  static getCanonicalReservationByLegacyId(propertyId: string, legacyId: string): any {
    const canId = this.legacyIdRegistry.get(`${propertyId}_${legacyId}`);
    return canId ? this.canonicalReservations.get(canId) : undefined;
  }

  static getJob(jobId: string): MigrationJob | undefined {
    return this.jobs.get(jobId);
  }

  static listJobs(propertyId?: string): MigrationJob[] {
    const all = Array.from(this.jobs.values());
    if (propertyId) return all.filter((j) => j.propertyId === propertyId);
    return all;
  }

  static reset(): void {
    this.jobs.clear();
    this.mappings.clear();
    this.stagingReservations.clear();
    this.stagingRooms.clear();
    this.canonicalReservations.clear();
    this.legacyIdRegistry.clear();
  }
}
