/**
 * Phase 15: Executable Business Correctness Invariant Engine
 * Enforces and verifies platform-wide transactional invariants across
 * room inventory, financial ledgers, tenant boundaries, and state machines.
 */

export type InvariantDomain = 'INVENTORY' | 'FINANCE' | 'SECURITY' | 'TENANT_ISOLATION' | 'STATE_MACHINE' | 'AI_SAFETY' | 'HARDWARE';
export type InvariantSeverity = 'SEV0_DATA_CORRUPTION' | 'SEV1_FINANCIAL_LOSS' | 'SEV2_OPERATIONAL_IMPACT' | 'SEV3_WARNING';
export type EnforcementMode = 'BLOCKING_TRIGGER' | 'SYNCHRONOUS_GATE' | 'CONTINUOUS_AUDITOR';
export type InvariantExecutionStatus = 'PASS' | 'VIOLATION_DETECTED' | 'ERROR';

export interface BusinessInvariantDefinition {
  invariantCode: string;
  title: string;
  domainCategory: InvariantDomain;
  severity: InvariantSeverity;
  formalExpression: string;
  enforcementMode: EnforcementMode;
  isActive: boolean;
}

export interface InvariantViolation {
  recordId: string;
  entityType: string;
  message: string;
  actualValue: any;
  expectedValue: any;
  timestamp: string;
}

export interface InvariantExecutionRecord {
  id: string;
  invariantCode: string;
  tenantId: string;
  executionScope: string;
  status: InvariantExecutionStatus;
  violationsCount: number;
  violationDetails: InvariantViolation[];
  evaluatedRecordsCount: number;
  durationMs: number;
  executedAt: string;
}

export class InvariantEngineService {
  private invariants: Map<string, BusinessInvariantDefinition> = new Map();
  private executionHistory: InvariantExecutionRecord[] = [];

  constructor() {
    this.seedDefaultInvariants();
  }

  private seedDefaultInvariants() {
    const defaults: BusinessInvariantDefinition[] = [
      {
        invariantCode: 'INV-01',
        title: 'Inventory Never Negative',
        domainCategory: 'INVENTORY',
        severity: 'SEV0_DATA_CORRUPTION',
        formalExpression: 'AllocatedRooms(t) <= TotalPhysicalRooms - OutOfOrderRooms(t)',
        enforcementMode: 'BLOCKING_TRIGGER',
        isActive: true,
      },
      {
        invariantCode: 'INV-02',
        title: 'Double-Entry General Ledger Zero-Sum',
        domainCategory: 'FINANCE',
        severity: 'SEV1_FINANCIAL_LOSS',
        formalExpression: 'SUM(Debits) - SUM(Credits) == 0',
        enforcementMode: 'BLOCKING_TRIGGER',
        isActive: true,
      },
      {
        invariantCode: 'INV-03',
        title: 'Zero Unlinked Folio Postings',
        domainCategory: 'FINANCE',
        severity: 'SEV1_FINANCIAL_LOSS',
        formalExpression: 'EXISTS(Reservation WHERE id == Folio.reservation_id AND status IN (CONFIRMED, CHECKED_IN))',
        enforcementMode: 'BLOCKING_TRIGGER',
        isActive: true,
      },
      {
        invariantCode: 'INV-04',
        title: 'Strict Multi-Tenant Isolation Boundary',
        domainCategory: 'TENANT_ISOLATION',
        severity: 'SEV0_DATA_CORRUPTION',
        formalExpression: 'ALL(row.tenant_id == SessionContext.tenant_id)',
        enforcementMode: 'BLOCKING_TRIGGER',
        isActive: true,
      },
      {
        invariantCode: 'INV-05',
        title: 'Reservation State Machine Progression',
        domainCategory: 'STATE_MACHINE',
        severity: 'SEV2_OPERATIONAL_IMPACT',
        formalExpression: 'INQUIRY -> CONFIRMED -> CHECKED_IN -> CHECKED_OUT',
        enforcementMode: 'SYNCHRONOUS_GATE',
        isActive: true,
      },
      {
        invariantCode: 'INV-06',
        title: 'Idempotent External Webhook Processing',
        domainCategory: 'FINANCE',
        severity: 'SEV1_FINANCIAL_LOSS',
        formalExpression: 'Execute(W1 o W2) == Execute(W1) where idempotency_key equal',
        enforcementMode: 'BLOCKING_TRIGGER',
        isActive: true,
      },
      {
        invariantCode: 'INV-07',
        title: 'Single Authoritative OTA Publisher Fencing',
        domainCategory: 'INVENTORY',
        severity: 'SEV0_DATA_CORRUPTION',
        formalExpression: 'COUNT(ActivePublishers(property_id, channel)) <= 1',
        enforcementMode: 'BLOCKING_TRIGGER',
        isActive: true,
      },
      {
        invariantCode: 'INV-08',
        title: 'AI Tool Permission Envelope',
        domainCategory: 'AI_SAFETY',
        severity: 'SEV1_FINANCIAL_LOSS',
        formalExpression: 'action.tool IN AllowedTools && action.impact <= AutonomousCeiling',
        enforcementMode: 'SYNCHRONOUS_GATE',
        isActive: true,
      },
      {
        invariantCode: 'INV-09',
        title: 'Immutable Financial Restatement Protocol',
        domainCategory: 'FINANCE',
        severity: 'SEV1_FINANCIAL_LOSS',
        formalExpression: 'UPDATE(Journal) == FORBIDDEN && DELETE(Journal) == FORBIDDEN',
        enforcementMode: 'BLOCKING_TRIGGER',
        isActive: true,
      },
    ];

    defaults.forEach((inv) => this.invariants.set(inv.invariantCode, inv));
  }

  public registerInvariant(definition: BusinessInvariantDefinition): void {
    this.invariants.set(definition.invariantCode, definition);
  }

  public getInvariants(): BusinessInvariantDefinition[] {
    return Array.from(this.invariants.values());
  }

  public evaluateInventoryInvariant(
    tenantId: string,
    propertyId: string,
    inventoryData: { totalRooms: number; outOfOrder: number; allocated: number }
  ): InvariantExecutionRecord {
    const startTime = Date.now();
    const available = inventoryData.totalRooms - inventoryData.outOfOrder;
    const isViolated = inventoryData.allocated > available || inventoryData.allocated < 0;

    const violations: InvariantViolation[] = isViolated
      ? [
          {
            recordId: propertyId,
            entityType: 'RoomInventory',
            message: `Allocated rooms (${inventoryData.allocated}) exceeds available capacity (${available}) or is negative`,
            actualValue: inventoryData.allocated,
            expectedValue: `<= ${available}`,
            timestamp: new Date().toISOString(),
          },
        ]
      : [];

    const record: InvariantExecutionRecord = {
      id: `exec-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`,
      invariantCode: 'INV-01',
      tenantId,
      executionScope: `property:${propertyId}`,
      status: isViolated ? 'VIOLATION_DETECTED' : 'PASS',
      violationsCount: violations.length,
      violationDetails: violations,
      evaluatedRecordsCount: 1,
      durationMs: Date.now() - startTime,
      executedAt: new Date().toISOString(),
    };

    this.executionHistory.push(record);
    return record;
  }

  public evaluateLedgerBalanceInvariant(
    tenantId: string,
    journalId: string,
    lines: { debitMinorUnits: number; creditMinorUnits: number }[]
  ): InvariantExecutionRecord {
    const startTime = Date.now();
    const totalDebits = lines.reduce((acc, l) => acc + l.debitMinorUnits, 0);
    const totalCredits = lines.reduce((acc, l) => acc + l.creditMinorUnits, 0);
    const variance = totalDebits - totalCredits;
    const isViolated = variance !== 0;

    const violations: InvariantViolation[] = isViolated
      ? [
          {
            recordId: journalId,
            entityType: 'JournalEntry',
            message: `Double-entry ledger imbalance: Debits (${totalDebits}) != Credits (${totalCredits}), Variance: ${variance}`,
            actualValue: { debits: totalDebits, credits: totalCredits },
            expectedValue: { variance: 0 },
            timestamp: new Date().toISOString(),
          },
        ]
      : [];

    const record: InvariantExecutionRecord = {
      id: `exec-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`,
      invariantCode: 'INV-02',
      tenantId,
      executionScope: `journal:${journalId}`,
      status: isViolated ? 'VIOLATION_DETECTED' : 'PASS',
      violationsCount: violations.length,
      violationDetails: violations,
      evaluatedRecordsCount: lines.length,
      durationMs: Date.now() - startTime,
      executedAt: new Date().toISOString(),
    };

    this.executionHistory.push(record);
    return record;
  }

  public evaluateTenantIsolationInvariant(
    expectedTenantId: string,
    queriedRows: { id: string; tenantId: string }[]
  ): InvariantExecutionRecord {
    const startTime = Date.now();
    const violations: InvariantViolation[] = [];

    queriedRows.forEach((row) => {
      if (row.tenantId !== expectedTenantId) {
        violations.push({
          recordId: row.id,
          entityType: 'CrossTenantRow',
          message: `Tenant isolation breach: Row belongs to tenant ${row.tenantId}, requested by ${expectedTenantId}`,
          actualValue: row.tenantId,
          expectedValue: expectedTenantId,
          timestamp: new Date().toISOString(),
        });
      }
    });

    const record: InvariantExecutionRecord = {
      id: `exec-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`,
      invariantCode: 'INV-04',
      tenantId: expectedTenantId,
      executionScope: 'tenant_isolation_boundary_query',
      status: violations.length > 0 ? 'VIOLATION_DETECTED' : 'PASS',
      violationsCount: violations.length,
      violationDetails: violations,
      evaluatedRecordsCount: queriedRows.length,
      durationMs: Date.now() - startTime,
      executedAt: new Date().toISOString(),
    };

    this.executionHistory.push(record);
    return record;
  }

  public getExecutionHistory(tenantId?: string): InvariantExecutionRecord[] {
    if (tenantId) {
      return this.executionHistory.filter((e) => e.tenantId === tenantId);
    }
    return [...this.executionHistory];
  }

  public reset(): void {
    this.invariants.clear();
    this.executionHistory = [];
    this.seedDefaultInvariants();
  }
}

export const invariantEngine = new InvariantEngineService();
