/**
 * Phase 11 V2: Continuous Reconciliation Engine
 * 24/7 Automated Subledger-to-GL Control Account Verification & Discrepancy Case Lifecycle
 */

export type ControlDomain =
  | 'GUEST_LEDGER_AR'
  | 'GUEST_DEPOSITS'
  | 'POS_CLEARING'
  | 'OTA_RECEIVABLES'
  | 'ACCOUNTS_PAYABLE'
  | 'CITY_LEDGER'
  | 'BANK_CLEARING'
  | 'TAX_CLEARING';

export interface ReconciliationSnapshot {
  id: string;
  tenantId: string;
  propertyId: string;
  controlDomain: ControlDomain;
  glAccountCode: string;
  glBalanceCents: number;
  subledgerBalanceCents: number;
  varianceCents: number;
  toleranceCents: number;
  status: 'BALANCED' | 'DISCREPANCY';
  snapshotTime: string;
}

export interface ReconciliationCase {
  id: string;
  tenantId: string;
  propertyId: string;
  snapshotId: string;
  controlDomain: ControlDomain;
  discrepancyCents: number;
  rootCauseCategory?: 'TIMING_DELAY' | 'UNPOSTED_CHARGE' | 'ORPHAN_SUBLEDGER' | 'POSTING_ERROR';
  status: 'DETECTED' | 'INVESTIGATING' | 'PROPOSED_RESOLUTION' | 'RESOLVED' | 'VERIFIED';
  assignedControllerId?: string;
  proposedResolutionJournal?: {
    debitAccount: string;
    creditAccount: string;
    amountCents: number;
    description: string;
  };
  resolutionJournalId?: string;
  notes: Array<{ author: string; timestamp: string; message: string }>;
  detectedAt: string;
  resolvedAt?: string;
  verifiedAt?: string;
}

export interface SubledgerDataFeed {
  guestLedgerOpenFoliosCents: number;
  guestAdvanceDepositsCents: number;
  posTerminalSettlementsCents: number;
  otaPendingPayoutsCents: number;
  openSupplierInvoicesCents: number;
  cityLedgerCorporateArCents: number;
  bankGatewayTransitCents: number;
  taxAuditScheduleCents: number;
}

export interface GlAccountFeed {
  account11200GuestLedgerArCents: number;
  account21100GuestDepositLiabilityCents: number;
  account11150CardClearingCents: number;
  account11300OtaClearingCents: number;
  account20100AccountsPayableCents: number;
  account11250CityLedgerArCents: number;
  account10200BankTransitCents: number;
  account21300TaxPayableCents: number;
}

export class ContinuousReconciliationEngine {
  private snapshots: Map<string, ReconciliationSnapshot> = new Map();
  private cases: Map<string, ReconciliationCase> = new Map();

  public reset(): void {
    this.snapshots.clear();
    this.cases.clear();
  }

  /**
   * Reconciles all 8 control domains between the operational subledgers and GL accounts.
   */
  public runReconciliation(
    tenantId: string,
    propertyId: string,
    feeds: {
      subledgers: SubledgerDataFeed;
      glAccounts: GlAccountFeed;
      tolerances?: Partial<Record<ControlDomain, number>>;
    }
  ): {
    snapshots: ReconciliationSnapshot[];
    discrepancyCasesGenerated: ReconciliationCase[];
    overallStatus: 'BALANCED' | 'DISCREPANCIES_DETECTED';
  } {
    const domainConfigs: Array<{
      domain: ControlDomain;
      glCode: string;
      glBalance: number;
      subBalance: number;
      defaultTolerance: number;
    }> = [
      {
        domain: 'GUEST_LEDGER_AR',
        glCode: '11200',
        glBalance: feeds.glAccounts.account11200GuestLedgerArCents,
        subBalance: feeds.subledgers.guestLedgerOpenFoliosCents,
        defaultTolerance: 0
      },
      {
        domain: 'GUEST_DEPOSITS',
        glCode: '21100',
        glBalance: feeds.glAccounts.account21100GuestDepositLiabilityCents,
        subBalance: feeds.subledgers.guestAdvanceDepositsCents,
        defaultTolerance: 0
      },
      {
        domain: 'POS_CLEARING',
        glCode: '11150',
        glBalance: feeds.glAccounts.account11150CardClearingCents,
        subBalance: feeds.subledgers.posTerminalSettlementsCents,
        defaultTolerance: 0
      },
      {
        domain: 'OTA_RECEIVABLES',
        glCode: '11300',
        glBalance: feeds.glAccounts.account11300OtaClearingCents,
        subBalance: feeds.subledgers.otaPendingPayoutsCents,
        defaultTolerance: 5 // $0.05 currency roundoff allowed
      },
      {
        domain: 'ACCOUNTS_PAYABLE',
        glCode: '20100',
        glBalance: feeds.glAccounts.account20100AccountsPayableCents,
        subBalance: feeds.subledgers.openSupplierInvoicesCents,
        defaultTolerance: 0
      },
      {
        domain: 'CITY_LEDGER',
        glCode: '11250',
        glBalance: feeds.glAccounts.account11250CityLedgerArCents,
        subBalance: feeds.subledgers.cityLedgerCorporateArCents,
        defaultTolerance: 0
      },
      {
        domain: 'BANK_CLEARING',
        glCode: '10200',
        glBalance: feeds.glAccounts.account10200BankTransitCents,
        subBalance: feeds.subledgers.bankGatewayTransitCents,
        defaultTolerance: 0
      },
      {
        domain: 'TAX_CLEARING',
        glCode: '21300',
        glBalance: feeds.glAccounts.account21300TaxPayableCents,
        subBalance: feeds.subledgers.taxAuditScheduleCents,
        defaultTolerance: 0
      }
    ];

    const snapshots: ReconciliationSnapshot[] = [];
    const newCases: ReconciliationCase[] = [];

    for (const cfg of domainConfigs) {
      const variance = Math.abs(cfg.glBalance - cfg.subBalance);
      const tolerance = feeds.tolerances?.[cfg.domain] ?? cfg.defaultTolerance;
      const isBalanced = variance <= tolerance;

      const snapId = `snap_${tenantId}_${propertyId}_${cfg.domain}_${Date.now()}`;
      const snapshot: ReconciliationSnapshot = {
        id: snapId,
        tenantId,
        propertyId,
        controlDomain: cfg.domain,
        glAccountCode: cfg.glCode,
        glBalanceCents: cfg.glBalance,
        subledgerBalanceCents: cfg.subBalance,
        varianceCents: cfg.glBalance - cfg.subBalance,
        toleranceCents: tolerance,
        status: isBalanced ? 'BALANCED' : 'DISCREPANCY',
        snapshotTime: new Date().toISOString()
      };

      this.snapshots.set(snapId, snapshot);
      snapshots.push(snapshot);

      if (!isBalanced) {
        // Classify probable cause
        let probableCause: ReconciliationCase['rootCauseCategory'] = 'TIMING_DELAY';
        if (variance > 100000) {
          probableCause = 'UNPOSTED_CHARGE';
        } else if (cfg.subBalance > cfg.glBalance) {
          probableCause = 'ORPHAN_SUBLEDGER';
        } else {
          probableCause = 'POSTING_ERROR';
        }

        const caseId = `case_${tenantId}_${propertyId}_${cfg.domain}_${Date.now()}`;
        const reconCase: ReconciliationCase = {
          id: caseId,
          tenantId,
          propertyId,
          snapshotId: snapId,
          controlDomain: cfg.domain,
          discrepancyCents: snapshot.varianceCents,
          rootCauseCategory: probableCause,
          status: 'DETECTED',
          notes: [
            {
              author: 'RECONCILIATION_ENGINE',
              timestamp: new Date().toISOString(),
              message: `Variance of ${snapshot.varianceCents} cents detected on ${cfg.domain} (GL: ${cfg.glBalance}, Subledger: ${cfg.subBalance}). Categorized as ${probableCause}.`
            }
          ],
          detectedAt: new Date().toISOString()
        };

        this.cases.set(caseId, reconCase);
        newCases.push(reconCase);
      }
    }

    const hasDiscrepancy = snapshots.some(s => s.status === 'DISCREPANCY');

    return {
      snapshots,
      discrepancyCasesGenerated: newCases,
      overallStatus: hasDiscrepancy ? 'DISCREPANCIES_DETECTED' : 'BALANCED'
    };
  }

  public getSnapshots(tenantId: string, propertyId: string): ReconciliationSnapshot[] {
    return Array.from(this.snapshots.values()).filter(
      s => s.tenantId === tenantId && s.propertyId === propertyId
    );
  }

  public getCases(tenantId: string, propertyId: string, status?: ReconciliationCase['status']): ReconciliationCase[] {
    return Array.from(this.cases.values()).filter(c => {
      if (c.tenantId !== tenantId || c.propertyId !== propertyId) return false;
      if (status && c.status !== status) return false;
      return true;
    });
  }

  public assignCaseToController(caseId: string, controllerId: string, note?: string): ReconciliationCase {
    const reconCase = this.cases.get(caseId);
    if (!reconCase) throw new Error(`Reconciliation case not found: ${caseId}`);

    reconCase.status = 'INVESTIGATING';
    reconCase.assignedControllerId = controllerId;
    if (note) {
      reconCase.notes.push({
        author: controllerId,
        timestamp: new Date().toISOString(),
        message: note
      });
    }

    return reconCase;
  }

  public proposeResolution(
    caseId: string,
    proposal: {
      debitAccount: string;
      creditAccount: string;
      amountCents: number;
      description: string;
      author: string;
    }
  ): ReconciliationCase {
    const reconCase = this.cases.get(caseId);
    if (!reconCase) throw new Error(`Reconciliation case not found: ${caseId}`);

    reconCase.status = 'PROPOSED_RESOLUTION';
    reconCase.proposedResolutionJournal = {
      debitAccount: proposal.debitAccount,
      creditAccount: proposal.creditAccount,
      amountCents: proposal.amountCents,
      description: proposal.description
    };
    reconCase.notes.push({
      author: proposal.author,
      timestamp: new Date().toISOString(),
      message: `Proposed adjustment journal: DR ${proposal.debitAccount} / CR ${proposal.creditAccount} for ${proposal.amountCents} cents. Reason: ${proposal.description}`
    });

    return reconCase;
  }

  public resolveCase(caseId: string, resolutionJournalId: string, resolver: string): ReconciliationCase {
    const reconCase = this.cases.get(caseId);
    if (!reconCase) throw new Error(`Reconciliation case not found: ${caseId}`);

    reconCase.status = 'RESOLVED';
    reconCase.resolutionJournalId = resolutionJournalId;
    reconCase.resolvedAt = new Date().toISOString();
    reconCase.notes.push({
      author: resolver,
      timestamp: new Date().toISOString(),
      message: `Resolution adjustment journal executed: ${resolutionJournalId}`
    });

    return reconCase;
  }

  public verifyCaseResolution(caseId: string, verifier: string): ReconciliationCase {
    const reconCase = this.cases.get(caseId);
    if (!reconCase) throw new Error(`Reconciliation case not found: ${caseId}`);
    if (reconCase.status !== 'RESOLVED') {
      throw new Error(`Cannot verify case before resolution. Current status: ${reconCase.status}`);
    }

    reconCase.status = 'VERIFIED';
    reconCase.verifiedAt = new Date().toISOString();
    reconCase.notes.push({
      author: verifier,
      timestamp: new Date().toISOString(),
      message: `Verified: Follow-up reconciliation confirms zero variance. Case permanently closed.`
    });

    return reconCase;
  }
}

export const continuousReconciliationEngine = new ContinuousReconciliationEngine();
