// AI HOTEL OS — PHASE 7
// Automated 10-Gate Launch Readiness Evaluator

export type LaunchReadinessStatus = 'READY' | 'CONDITIONALLY_READY' | 'BLOCKED';

export interface LaunchChecklistItem {
  id: string;
  gateNumber: number;
  title: string;
  isMandatory: boolean;
  isPassed: boolean;
  evidenceReference?: string;
  notes?: string;
}

export interface LaunchReadinessReport {
  propertyId: string;
  evaluationVersion: string;
  status: LaunchReadinessStatus;
  checklist: LaunchChecklistItem[];
  blockingReasons: string[];
  evaluatedBy: string;
  evaluatedAt: string;
}

export class LaunchReadinessEngineService {
  private static reports: Map<string, LaunchReadinessReport> = new Map(); // propertyId -> report

  static evaluateProperty(params: {
    propertyId: string;
    evaluatedBy: string;
    evidence: {
      isReconciliationApproved: boolean;
      areFutureBookingsImported: boolean;
      areFolioBalancesReconciled: boolean;
      isSinglePublisherConfirmed: boolean;
      isBackupDrillPassed: boolean;
      arePermissionsTested: boolean;
      areWorkflowsVerified: boolean;
      isSupportReady: boolean;
      areOtaStatusesAccurate: boolean;
      isOwnerSignedOff: boolean;
    };
  }): LaunchReadinessReport {
    const checklist: LaunchChecklistItem[] = [
      {
        id: 'gate_1',
        gateNumber: 1,
        title: 'Reservation and inventory reconciliation approved',
        isMandatory: true,
        isPassed: params.evidence.isReconciliationApproved,
        evidenceReference: params.evidence.isReconciliationApproved ? 'MIGRATION_RECON_BALANCED' : undefined,
      },
      {
        id: 'gate_2',
        gateNumber: 2,
        title: 'Future bookings imported and independently verified',
        isMandatory: true,
        isPassed: params.evidence.areFutureBookingsImported,
        evidenceReference: params.evidence.areFutureBookingsImported ? 'CANONICAL_BOOKINGS_VERIFIED' : undefined,
      },
      {
        id: 'gate_3',
        gateNumber: 3,
        title: 'Financial opening balances reconciled',
        isMandatory: true,
        isPassed: params.evidence.areFolioBalancesReconciled,
        evidenceReference: params.evidence.areFolioBalancesReconciled ? 'OPENING_BALANCE_LEDGER_SIGNED' : undefined,
      },
      {
        id: 'gate_4',
        gateNumber: 4,
        title: 'Single authoritative inventory publisher confirmed',
        isMandatory: true,
        isPassed: params.evidence.isSinglePublisherConfirmed,
        evidenceReference: params.evidence.isSinglePublisherConfirmed ? 'INCUMBENT_CHANNEL_MANAGER_OFFLINE' : undefined,
      },
      {
        id: 'gate_5',
        gateNumber: 5,
        title: 'Backup and restore drill passed (RPO < 5m, RTO < 15m)',
        isMandatory: true,
        isPassed: params.evidence.isBackupDrillPassed,
        evidenceReference: params.evidence.isBackupDrillPassed ? 'SANDBOX_DR_DRILL_PASSED' : undefined,
      },
      {
        id: 'gate_6',
        gateNumber: 6,
        title: 'Tenant isolation and staff permissions tested',
        isMandatory: true,
        isPassed: params.evidence.arePermissionsTested,
        evidenceReference: params.evidence.arePermissionsTested ? 'RBAC_SECURITY_AUDIT_PASSED' : undefined,
      },
      {
        id: 'gate_7',
        gateNumber: 7,
        title: 'Front desk and night audit workflows verified',
        isMandatory: true,
        isPassed: params.evidence.areWorkflowsVerified,
        evidenceReference: params.evidence.areWorkflowsVerified ? 'OPERATIONS_UAT_PASSED' : undefined,
      },
      {
        id: 'gate_8',
        gateNumber: 8,
        title: 'Support team and incident escalation ready',
        isMandatory: false,
        isPassed: params.evidence.isSupportReady,
        evidenceReference: params.evidence.isSupportReady ? 'SUPPORT_SLA_ROSTER_ACTIVE' : undefined,
      },
      {
        id: 'gate_9',
        gateNumber: 9,
        title: 'OTA connections accurately show approved or blocked status',
        isMandatory: true,
        isPassed: params.evidence.areOtaStatusesAccurate,
        evidenceReference: params.evidence.areOtaStatusesAccurate ? 'OTA_REGISTRY_VERIFIED' : undefined,
      },
      {
        id: 'gate_10',
        gateNumber: 10,
        title: 'Hotel owner signs off on cutover and go-live',
        isMandatory: true,
        isPassed: params.evidence.isOwnerSignedOff,
        evidenceReference: params.evidence.isOwnerSignedOff ? 'OWNER_DIGITAL_SIGNATURE_CAPTURED' : undefined,
      },
    ];

    const blockingReasons: string[] = [];
    for (const item of checklist) {
      if (item.isMandatory && !item.isPassed) {
        blockingReasons.push(`Mandatory Gate #${item.gateNumber} Failed: ${item.title}`);
      }
    }

    let status: LaunchReadinessStatus = 'READY';
    if (blockingReasons.length > 0) {
      status = 'BLOCKED';
    } else if (!params.evidence.isSupportReady) {
      status = 'CONDITIONALLY_READY';
    }

    const report: LaunchReadinessReport = {
      propertyId: params.propertyId,
      evaluationVersion: '1.0',
      status,
      checklist,
      blockingReasons,
      evaluatedBy: params.evaluatedBy,
      evaluatedAt: new Date().toISOString(),
    };

    this.reports.set(params.propertyId, report);
    return report;
  }

  static getReport(propertyId: string): LaunchReadinessReport | undefined {
    return this.reports.get(propertyId);
  }

  static reset(): void {
    this.reports.clear();
  }
}
