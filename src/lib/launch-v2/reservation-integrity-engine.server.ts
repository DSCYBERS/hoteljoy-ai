// AI HOTEL OS — PHASE 7 V2
// Reservation Integrity Engine: Per-Stay-Date Inventory Balancing & 7 Discrepancy Classes

export type IntegrityDiscrepancyType =
  | 'MISSING_RECORD'
  | 'DUPLICATE_RECORD'
  | 'CONFLICTING_RECORD'
  | 'UNMAPPED_ENTITY'
  | 'INVALID_STATUS'
  | 'INVENTORY_MISMATCH'
  | 'FINANCIAL_MISMATCH';

export interface IntegrityFinding {
  id: string;
  propertyId: string;
  discrepancyType: IntegrityDiscrepancyType;
  severity: 'INFO' | 'WARNING' | 'CRITICAL';
  entityId: string;
  description: string;
  sourceValue?: any;
  targetValue?: any;
  status: 'OPEN' | 'RESOLVED' | 'WAIVED';
  resolvedBy?: string;
  resolvedAt?: string;
}

export interface StayDateInventoryAudit {
  propertyId: string;
  date: string; // YYYY-MM-DD
  roomType: string;
  physicalCapacity: number;
  activeReservationsCount: number;
  cancelledReservationsCount: number;
  remainingAvailable: number;
  isBalanced: boolean;
  delta: number;
}

export class ReservationIntegrityEngineService {
  private static findings: Map<string, IntegrityFinding> = new Map();
  private static dateAudits: Map<string, StayDateInventoryAudit> = new Map(); // `${propertyId}:${date}:${roomType}` -> audit

  public static reset(): void {
    this.findings.clear();
    this.dateAudits.clear();
  }

  /**
   * Run an audit across stay dates and active vs cancelled reservations
   */
  public static auditInventoryBalance(params: {
    propertyId: string;
    stayDates: string[]; // array of YYYY-MM-DD
    roomType: string;
    physicalCapacity: number;
    reservations: Array<{
      id: string;
      roomType: string;
      checkInDate: string;
      checkOutDate: string;
      status: string;
      externalBookingId?: string;
      otaChannel?: string;
    }>;
  }): { audits: StayDateInventoryAudit[]; findings: IntegrityFinding[] } {
    const audits: StayDateInventoryAudit[] = [];
    const newFindings: IntegrityFinding[] = [];

    // Filter relevant reservations for roomType
    const matchingReservations = params.reservations.filter((r) => r.roomType === params.roomType);

    for (const d of params.stayDates) {
      let activeCount = 0;
      let cancelledCount = 0;

      for (const res of matchingReservations) {
        // A reservation spans stay dates [checkInDate, checkOutDate)
        if (d >= res.checkInDate && d < res.checkOutDate) {
          if (res.status === 'CANCELLED') {
            cancelledCount++;
            // Invariant verification: Cancelled bookings NEVER consume inventory
          } else if (res.status === 'CONFIRMED' || res.status === 'IN_HOUSE') {
            activeCount++;
          }
        }
      }

      const remaining = params.physicalCapacity - activeCount;
      const isBalanced = remaining >= 0;
      const delta = isBalanced ? 0 : Math.abs(remaining);

      const audit: StayDateInventoryAudit = {
        propertyId: params.propertyId,
        date: d,
        roomType: params.roomType,
        physicalCapacity: params.physicalCapacity,
        activeReservationsCount: activeCount,
        cancelledReservationsCount: cancelledCount,
        remainingAvailable: Math.max(0, remaining),
        isBalanced,
        delta,
      };

      const auditKey = `${params.propertyId}:${d}:${params.roomType}`;
      this.dateAudits.set(auditKey, audit);
      audits.push(audit);

      if (!isBalanced) {
        const finding: IntegrityFinding = {
          id: `fnd_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
          propertyId: params.propertyId,
          discrepancyType: 'INVENTORY_MISMATCH',
          severity: 'CRITICAL',
          entityId: `${d}:${params.roomType}`,
          description: `Overbooking detected for ${params.roomType} on ${d}: active bookings (${activeCount}) exceed physical capacity (${params.physicalCapacity})`,
          sourceValue: activeCount,
          targetValue: params.physicalCapacity,
          status: 'OPEN',
        };
        this.findings.set(finding.id, finding);
        newFindings.push(finding);
      }
    }

    return { audits, findings: newFindings };
  }

  /**
   * Log an integrity finding into the registry
   */
  public static recordFinding(params: {
    propertyId: string;
    discrepancyType: IntegrityDiscrepancyType;
    severity: 'INFO' | 'WARNING' | 'CRITICAL';
    entityId: string;
    description: string;
    sourceValue?: any;
    targetValue?: any;
  }): IntegrityFinding {
    const finding: IntegrityFinding = {
      id: `fnd_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
      propertyId: params.propertyId,
      discrepancyType: params.discrepancyType,
      severity: params.severity,
      entityId: params.entityId,
      description: params.description,
      sourceValue: params.sourceValue,
      targetValue: params.targetValue,
      status: 'OPEN',
    };
    this.findings.set(finding.id, finding);
    return finding;
  }

  /**
   * Resolve or waive an integrity finding
   */
  public static resolveFinding(params: {
    findingId: string;
    action: 'RESOLVE' | 'WAIVE';
    resolvedBy: string;
  }): IntegrityFinding {
    const finding = this.findings.get(params.findingId);
    if (!finding) throw new Error(`Finding ${params.findingId} not found`);

    finding.status = params.action === 'RESOLVE' ? 'RESOLVED' : 'WAIVED';
    finding.resolvedBy = params.resolvedBy;
    finding.resolvedAt = new Date().toISOString();
    return finding;
  }

  public static getFindings(propertyId: string): IntegrityFinding[] {
    return Array.from(this.findings.values()).filter((f) => f.propertyId === propertyId);
  }

  public static getAudits(propertyId: string): StayDateInventoryAudit[] {
    return Array.from(this.dateAudits.values()).filter((a) => a.propertyId === propertyId);
  }
}
