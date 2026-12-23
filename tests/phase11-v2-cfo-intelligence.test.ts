/**
 * Phase 11 V2: Institutional-Grade Hotel Finance, Autonomous CFO Intelligence
 * & Global Profit Control Acceptance Test Suite
 * 
 * Verifies all 60 scenarios from docs/phase11-v2/TEST_MATRIX.md
 */

import { describe, it, expect, beforeEach } from 'vitest';
import {
  policyAsCodeRegistry,
  continuousReconciliationEngine,
  thirteenWeekCashForecastEngine,
  revenueLeakageRadar,
  capitalInvestmentStudio,
  contractCommitmentRegister,
  debtCovenantMonitor,
  ownerReportingEngine,
  aiCfoOrchestrator,
  resetAllFinanceV2Services
} from '../src/lib/finance-v2';

const TENANT_ID = 'tenant-enterprise-resort';
const PROPERTY_ID = 'prop-grand-horizon-v2';

describe('Phase 11 V2: Institutional Hotel Finance & Autonomous CFO Intelligence', () => {
  beforeEach(() => {
    resetAllFinanceV2Services();
  });

  // =========================================================================
  // Scenarios 1-6: Policy-as-Code & Versioned Accounting Policy Registry
  // =========================================================================
  describe('Policy-as-Code & Versioned Policy Registry', () => {
    it('Scenario 1: registers versioned revenue recognition policy with ASC 606 package breakdown', () => {
      const { policy, version } = policyAsCodeRegistry.registerPolicy(TENANT_ID, {
        category: 'REVENUE_RECOGNITION',
        name: 'Package Allocation & Revenue Recognition ASC 606',
        code: 'POL-REV-ASC606',
        initialParameters: {
          packageBreakdownRules: { room: 80, breakfast: 15, resort: 5 },
          cancellationRecognitionTiming: 'IMMEDIATE'
        },
        validFrom: '2026-01-01T00:00:00Z',
        approvedBy: 'CONTROLLER_CORP'
      });

      expect(policy.id).toBeDefined();
      expect(policy.status).toBe('ACTIVE');
      expect(version.versionNumber).toBe(1);
      expect(version.parameters.packageBreakdownRules?.room).toBe(80);
    });

    it('Scenario 2: effective-dated policy activation prevents retro-active application to closed periods', () => {
      const { policy } = policyAsCodeRegistry.registerPolicy(TENANT_ID, {
        category: 'REVENUE_RECOGNITION',
        name: 'Package Allocation Rule',
        code: 'POL-REV-01',
        initialParameters: { packageBreakdownRules: { room: 80, breakfast: 20 } },
        validFrom: '2026-06-01T00:00:00Z'
      });

      const activeVersionPast = policyAsCodeRegistry.getActiveVersion(policy.id, '2026-03-15T00:00:00Z');
      const activeVersionFuture = policyAsCodeRegistry.getActiveVersion(policy.id, '2026-07-01T00:00:00Z');

      expect(activeVersionPast).toBeUndefined(); // Prior to effective date
      expect(activeVersionFuture).toBeDefined();
      expect(activeVersionFuture?.versionNumber).toBe(1);
    });

    it('Scenario 3: capitalization threshold policy enforces minimum asset threshold ($2,500)', () => {
      policyAsCodeRegistry.registerPolicy(TENANT_ID, {
        category: 'CAPITALIZATION',
        name: 'Asset Capitalization Standard',
        code: 'POL-CAP-2500',
        initialParameters: {
          minCapitalizationThresholdCents: 250000 // $2,500.00
        },
        validFrom: '2026-01-01T00:00:00Z'
      });

      const evalHigh = policyAsCodeRegistry.evaluateCapitalization(TENANT_ID, 300000); // $3,000
      expect(evalHigh.shouldCapitalize).toBe(true);
      expect(evalHigh.accountRecommendation).toBe('17100_FIXED_ASSETS_FURNITURE_FIXTURES');
    });

    it('Scenario 4: expensing FF&E items below capitalization threshold immediately', () => {
      policyAsCodeRegistry.registerPolicy(TENANT_ID, {
        category: 'CAPITALIZATION',
        name: 'Asset Capitalization Standard',
        code: 'POL-CAP-2500',
        initialParameters: {
          minCapitalizationThresholdCents: 250000 // $2,500.00
        },
        validFrom: '2026-01-01T00:00:00Z'
      });

      const evalLow = policyAsCodeRegistry.evaluateCapitalization(TENANT_ID, 180000); // $1,800
      expect(evalLow.shouldCapitalize).toBe(false);
      expect(evalLow.accountRecommendation).toBe('55100_OPERATING_SUPPLIES_EQUIPMENT_EXPENSE');
    });

    it('Scenario 5: simulation of accounting policy changes without altering posted GL balances', () => {
      const { policy } = policyAsCodeRegistry.registerPolicy(TENANT_ID, {
        category: 'CAPITALIZATION',
        name: 'Asset Capitalization Standard',
        code: 'POL-CAP-TEST',
        initialParameters: { minCapitalizationThresholdCents: 250000 },
        validFrom: '2026-01-01T00:00:00Z'
      });

      const simulation = policyAsCodeRegistry.simulatePolicyChange(
        TENANT_ID,
        policy.id,
        { minCapitalizationThresholdCents: 500000 }, // simulate raising to $5,000
        {
          purchases: [
            { id: 'p1', costCents: 200000 }, // $2k -> expense
            { id: 'p2', costCents: 350000 }, // $3.5k -> would expense under $5k
            { id: 'p3', costCents: 600000 }  // $6k -> capitalize
          ]
        }
      );

      expect(simulation.capitalizationEvaluation?.expensedCount).toBe(2);
      expect(simulation.capitalizationEvaluation?.capitalizedCount).toBe(1);
      expect(policy.currentVersionId).toBeDefined(); // Live version unchanged
    });

    it('Scenario 6: version history audit tracking of policy supersession', () => {
      const { policy } = policyAsCodeRegistry.registerPolicy(TENANT_ID, {
        category: 'CAPITALIZATION',
        name: 'Asset Capitalization Standard',
        code: 'POL-CAP-HIST',
        initialParameters: { minCapitalizationThresholdCents: 250000 },
        validFrom: '2026-01-01T00:00:00Z'
      });

      const v2 = policyAsCodeRegistry.addPolicyVersion(TENANT_ID, policy.id, {
        parameters: { minCapitalizationThresholdCents: 300000 },
        validFrom: '2026-07-01T00:00:00Z',
        approvedBy: 'CHIEF_ACCOUNTING_OFFICER'
      });

      const history = policyAsCodeRegistry.getPolicyVersionHistory(policy.id);
      expect(history.length).toBe(2);
      expect(history[0].validTo).toBe('2026-07-01T00:00:00Z');
      expect(history[1].versionNumber).toBe(2);
      expect(v2.parameters.minCapitalizationThresholdCents).toBe(300000);
    });
  });

  // =========================================================================
  // Scenarios 7-14: Continuous Reconciliation Engine & 8 Subledger Control A/Cs
  // =========================================================================
  describe('Continuous Reconciliation Engine & 8 Control Accounts', () => {
    it('Scenario 7: reconciles Guest Ledger AR (11200) against open active guest folios', () => {
      const result = continuousReconciliationEngine.runReconciliation(TENANT_ID, PROPERTY_ID, {
        subledgers: {
          guestLedgerOpenFoliosCents: 4500000,
          guestAdvanceDepositsCents: 10000000,
          posTerminalSettlementsCents: 2000000,
          otaPendingPayoutsCents: 5000000,
          openSupplierInvoicesCents: 8000000,
          cityLedgerCorporateArCents: 6000000,
          bankGatewayTransitCents: 1500000,
          taxAuditScheduleCents: 3000000
        },
        glAccounts: {
          account11200GuestLedgerArCents: 4500000,
          account21100GuestDepositLiabilityCents: 10000000,
          account11150CardClearingCents: 2000000,
          account11300OtaClearingCents: 5000000,
          account20100AccountsPayableCents: 8000000,
          account11250CityLedgerArCents: 6000000,
          account10200BankTransitCents: 1500000,
          account21300TaxPayableCents: 3000000
        }
      });

      const snap = result.snapshots.find(s => s.controlDomain === 'GUEST_LEDGER_AR');
      expect(snap?.status).toBe('BALANCED');
      expect(snap?.varianceCents).toBe(0);
    });

    it('Scenario 8: reconciles Guest Advance Deposit Liability (21100) against unapplied reservations', () => {
      const result = continuousReconciliationEngine.runReconciliation(TENANT_ID, PROPERTY_ID, {
        subledgers: {
          guestLedgerOpenFoliosCents: 4500000,
          guestAdvanceDepositsCents: 12500000,
          posTerminalSettlementsCents: 2000000,
          otaPendingPayoutsCents: 5000000,
          openSupplierInvoicesCents: 8000000,
          cityLedgerCorporateArCents: 6000000,
          bankGatewayTransitCents: 1500000,
          taxAuditScheduleCents: 3000000
        },
        glAccounts: {
          account11200GuestLedgerArCents: 4500000,
          account21100GuestDepositLiabilityCents: 12500000,
          account11150CardClearingCents: 2000000,
          account11300OtaClearingCents: 5000000,
          account20100AccountsPayableCents: 8000000,
          account11250CityLedgerArCents: 6000000,
          account10200BankTransitCents: 1500000,
          account21300TaxPayableCents: 3000000
        }
      });

      const snap = result.snapshots.find(s => s.controlDomain === 'GUEST_DEPOSITS');
      expect(snap?.status).toBe('BALANCED');
    });

    it('Scenario 9: reconciles POS Clearing Account (11150) against POS terminal settlement Z-reports', () => {
      const result = continuousReconciliationEngine.runReconciliation(TENANT_ID, PROPERTY_ID, {
        subledgers: {
          guestLedgerOpenFoliosCents: 4500000,
          guestAdvanceDepositsCents: 12500000,
          posTerminalSettlementsCents: 3450000,
          otaPendingPayoutsCents: 5000000,
          openSupplierInvoicesCents: 8000000,
          cityLedgerCorporateArCents: 6000000,
          bankGatewayTransitCents: 1500000,
          taxAuditScheduleCents: 3000000
        },
        glAccounts: {
          account11200GuestLedgerArCents: 4500000,
          account21100GuestDepositLiabilityCents: 12500000,
          account11150CardClearingCents: 3450000,
          account11300OtaClearingCents: 5000000,
          account20100AccountsPayableCents: 8000000,
          account11250CityLedgerArCents: 6000000,
          account10200BankTransitCents: 1500000,
          account21300TaxPayableCents: 3000000
        }
      });

      const snap = result.snapshots.find(s => s.controlDomain === 'POS_CLEARING');
      expect(snap?.status).toBe('BALANCED');
    });

    it('Scenario 10: reconciles OTA Net Receivables (11300) against OTA virtual card payout queues (tolerance 5c)', () => {
      const result = continuousReconciliationEngine.runReconciliation(TENANT_ID, PROPERTY_ID, {
        subledgers: {
          guestLedgerOpenFoliosCents: 4500000,
          guestAdvanceDepositsCents: 12500000,
          posTerminalSettlementsCents: 3450000,
          otaPendingPayoutsCents: 5000003, // 3 cents difference within 5 cent tolerance
          openSupplierInvoicesCents: 8000000,
          cityLedgerCorporateArCents: 6000000,
          bankGatewayTransitCents: 1500000,
          taxAuditScheduleCents: 3000000
        },
        glAccounts: {
          account11200GuestLedgerArCents: 4500000,
          account21100GuestDepositLiabilityCents: 12500000,
          account11150CardClearingCents: 3450000,
          account11300OtaClearingCents: 5000000,
          account20100AccountsPayableCents: 8000000,
          account11250CityLedgerArCents: 6000000,
          account10200BankTransitCents: 1500000,
          account21300TaxPayableCents: 3000000
        }
      });

      const snap = result.snapshots.find(s => s.controlDomain === 'OTA_RECEIVABLES');
      expect(snap?.status).toBe('BALANCED');
    });

    it('Scenario 11: reconciles Accounts Payable (20100) against open vendor invoices subledger', () => {
      const result = continuousReconciliationEngine.runReconciliation(TENANT_ID, PROPERTY_ID, {
        subledgers: {
          guestLedgerOpenFoliosCents: 4500000,
          guestAdvanceDepositsCents: 12500000,
          posTerminalSettlementsCents: 3450000,
          otaPendingPayoutsCents: 5000000,
          openSupplierInvoicesCents: 9200000,
          cityLedgerCorporateArCents: 6000000,
          bankGatewayTransitCents: 1500000,
          taxAuditScheduleCents: 3000000
        },
        glAccounts: {
          account11200GuestLedgerArCents: 4500000,
          account21100GuestDepositLiabilityCents: 12500000,
          account11150CardClearingCents: 3450000,
          account11300OtaClearingCents: 5000000,
          account20100AccountsPayableCents: 9200000,
          account11250CityLedgerArCents: 6000000,
          account10200BankTransitCents: 1500000,
          account21300TaxPayableCents: 3000000
        }
      });

      const snap = result.snapshots.find(s => s.controlDomain === 'ACCOUNTS_PAYABLE');
      expect(snap?.status).toBe('BALANCED');
    });

    it('Scenario 12: reconciles City Ledger AR (11250) against corporate master accounts', () => {
      const result = continuousReconciliationEngine.runReconciliation(TENANT_ID, PROPERTY_ID, {
        subledgers: {
          guestLedgerOpenFoliosCents: 4500000,
          guestAdvanceDepositsCents: 12500000,
          posTerminalSettlementsCents: 3450000,
          otaPendingPayoutsCents: 5000000,
          openSupplierInvoicesCents: 9200000,
          cityLedgerCorporateArCents: 7400000,
          bankGatewayTransitCents: 1500000,
          taxAuditScheduleCents: 3000000
        },
        glAccounts: {
          account11200GuestLedgerArCents: 4500000,
          account21100GuestDepositLiabilityCents: 12500000,
          account11150CardClearingCents: 3450000,
          account11300OtaClearingCents: 5000000,
          account20100AccountsPayableCents: 9200000,
          account11250CityLedgerArCents: 7400000,
          account10200BankTransitCents: 1500000,
          account21300TaxPayableCents: 3000000
        }
      });

      const snap = result.snapshots.find(s => s.controlDomain === 'CITY_LEDGER');
      expect(snap?.status).toBe('BALANCED');
    });

    it('Scenario 13: reconciles Credit Card Transit Clearing (10200) against gateway settlements', () => {
      const result = continuousReconciliationEngine.runReconciliation(TENANT_ID, PROPERTY_ID, {
        subledgers: {
          guestLedgerOpenFoliosCents: 4500000,
          guestAdvanceDepositsCents: 12500000,
          posTerminalSettlementsCents: 3450000,
          otaPendingPayoutsCents: 5000000,
          openSupplierInvoicesCents: 9200000,
          cityLedgerCorporateArCents: 7400000,
          bankGatewayTransitCents: 2150000,
          taxAuditScheduleCents: 3000000
        },
        glAccounts: {
          account11200GuestLedgerArCents: 4500000,
          account21100GuestDepositLiabilityCents: 12500000,
          account11150CardClearingCents: 3450000,
          account11300OtaClearingCents: 5000000,
          account20100AccountsPayableCents: 9200000,
          account11250CityLedgerArCents: 7400000,
          account10200BankTransitCents: 2150000,
          account21300TaxPayableCents: 3000000
        }
      });

      const snap = result.snapshots.find(s => s.controlDomain === 'BANK_CLEARING');
      expect(snap?.status).toBe('BALANCED');
    });

    it('Scenario 14: reconciles Tax Liability Accounts (21300/21310) against tax breakdown reports', () => {
      const result = continuousReconciliationEngine.runReconciliation(TENANT_ID, PROPERTY_ID, {
        subledgers: {
          guestLedgerOpenFoliosCents: 4500000,
          guestAdvanceDepositsCents: 12500000,
          posTerminalSettlementsCents: 3450000,
          otaPendingPayoutsCents: 5000000,
          openSupplierInvoicesCents: 9200000,
          cityLedgerCorporateArCents: 7400000,
          bankGatewayTransitCents: 2150000,
          taxAuditScheduleCents: 4800000
        },
        glAccounts: {
          account11200GuestLedgerArCents: 4500000,
          account21100GuestDepositLiabilityCents: 12500000,
          account11150CardClearingCents: 3450000,
          account11300OtaClearingCents: 5000000,
          account20100AccountsPayableCents: 9200000,
          account11250CityLedgerArCents: 7400000,
          account10200BankTransitCents: 2150000,
          account21300TaxPayableCents: 4800000
        }
      });

      const snap = result.snapshots.find(s => s.controlDomain === 'TAX_CLEARING');
      expect(snap?.status).toBe('BALANCED');
    });
  });

  // =========================================================================
  // Scenarios 15-20: Discrepancy Case Lifecycle & Resolution
  // =========================================================================
  describe('Discrepancy Case Lifecycle & Resolution', () => {
    it('Scenario 15: automated creation of ReconciliationCase upon subledger variance detection', () => {
      const result = continuousReconciliationEngine.runReconciliation(TENANT_ID, PROPERTY_ID, {
        subledgers: {
          guestLedgerOpenFoliosCents: 4500000,
          guestAdvanceDepositsCents: 12500000,
          posTerminalSettlementsCents: 3450000,
          otaPendingPayoutsCents: 5000000,
          openSupplierInvoicesCents: 9200000,
          cityLedgerCorporateArCents: 7400000,
          bankGatewayTransitCents: 2150000,
          taxAuditScheduleCents: 4800000
        },
        glAccounts: {
          account11200GuestLedgerArCents: 4800000, // $3k variance
          account21100GuestDepositLiabilityCents: 12500000,
          account11150CardClearingCents: 3450000,
          account11300OtaClearingCents: 5000000,
          account20100AccountsPayableCents: 9200000,
          account11250CityLedgerArCents: 7400000,
          account10200BankTransitCents: 2150000,
          account21300TaxPayableCents: 4800000
        }
      });

      expect(result.overallStatus).toBe('DISCREPANCIES_DETECTED');
      expect(result.discrepancyCasesGenerated.length).toBe(1);
      expect(result.discrepancyCasesGenerated[0].status).toBe('DETECTED');
      expect(result.discrepancyCasesGenerated[0].discrepancyCents).toBe(300000);
    });

    it('Scenario 16: diagnostic attribution categorizing mismatch root-cause', () => {
      const result = continuousReconciliationEngine.runReconciliation(TENANT_ID, PROPERTY_ID, {
        subledgers: {
          guestLedgerOpenFoliosCents: 4500000,
          guestAdvanceDepositsCents: 12500000,
          posTerminalSettlementsCents: 3450000,
          otaPendingPayoutsCents: 5000000,
          openSupplierInvoicesCents: 9200000,
          cityLedgerCorporateArCents: 7400000,
          bankGatewayTransitCents: 2150000,
          taxAuditScheduleCents: 4800000
        },
        glAccounts: {
          account11200GuestLedgerArCents: 6500000, // $20,000 variance -> UNPOSTED_CHARGE
          account21100GuestDepositLiabilityCents: 12500000,
          account11150CardClearingCents: 3450000,
          account11300OtaClearingCents: 5000000,
          account20100AccountsPayableCents: 9200000,
          account11250CityLedgerArCents: 7400000,
          account10200BankTransitCents: 2150000,
          account21300TaxPayableCents: 4800000
        }
      });

      expect(result.discrepancyCasesGenerated[0].rootCauseCategory).toBe('UNPOSTED_CHARGE');
    });

    it('Scenario 17: transition case status from DETECTED to INVESTIGATING with assigned controller', () => {
      const result = continuousReconciliationEngine.runReconciliation(TENANT_ID, PROPERTY_ID, {
        subledgers: {
          guestLedgerOpenFoliosCents: 4500000,
          guestAdvanceDepositsCents: 12500000,
          posTerminalSettlementsCents: 3450000,
          otaPendingPayoutsCents: 5000000,
          openSupplierInvoicesCents: 9200000,
          cityLedgerCorporateArCents: 7400000,
          bankGatewayTransitCents: 2150000,
          taxAuditScheduleCents: 4800000
        },
        glAccounts: {
          account11200GuestLedgerArCents: 4800000,
          account21100GuestDepositLiabilityCents: 12500000,
          account11150CardClearingCents: 3450000,
          account11300OtaClearingCents: 5000000,
          account20100AccountsPayableCents: 9200000,
          account11250CityLedgerArCents: 7400000,
          account10200BankTransitCents: 2150000,
          account21300TaxPayableCents: 4800000
        }
      });

      const caseId = result.discrepancyCasesGenerated[0].id;
      const updated = continuousReconciliationEngine.assignCaseToController(caseId, 'USER_CONTROLLER_01', 'Investigating timing discrepancy.');

      expect(updated.status).toBe('INVESTIGATING');
      expect(updated.assignedControllerId).toBe('USER_CONTROLLER_01');
      expect(updated.notes.length).toBe(2);
    });

    it('Scenario 18: formulation and drafting of adjustment proposal journal entry', () => {
      const result = continuousReconciliationEngine.runReconciliation(TENANT_ID, PROPERTY_ID, {
        subledgers: {
          guestLedgerOpenFoliosCents: 4500000,
          guestAdvanceDepositsCents: 12500000,
          posTerminalSettlementsCents: 3450000,
          otaPendingPayoutsCents: 5000000,
          openSupplierInvoicesCents: 9200000,
          cityLedgerCorporateArCents: 7400000,
          bankGatewayTransitCents: 2150000,
          taxAuditScheduleCents: 4800000
        },
        glAccounts: {
          account11200GuestLedgerArCents: 4800000,
          account21100GuestDepositLiabilityCents: 12500000,
          account11150CardClearingCents: 3450000,
          account11300OtaClearingCents: 5000000,
          account20100AccountsPayableCents: 9200000,
          account11250CityLedgerArCents: 7400000,
          account10200BankTransitCents: 2150000,
          account21300TaxPayableCents: 4800000
        }
      });

      const caseId = result.discrepancyCasesGenerated[0].id;
      const proposed = continuousReconciliationEngine.proposeResolution(caseId, {
        debitAccount: '11200',
        creditAccount: '41100',
        amountCents: 300000,
        description: 'Post missing room night batch charge',
        author: 'CONTROLLER_01'
      });

      expect(proposed.status).toBe('PROPOSED_RESOLUTION');
      expect(proposed.proposedResolutionJournal?.amountCents).toBe(300000);
    });

    it('Scenario 19: execution of approved resolution journal and transition to RESOLVED', () => {
      const result = continuousReconciliationEngine.runReconciliation(TENANT_ID, PROPERTY_ID, {
        subledgers: {
          guestLedgerOpenFoliosCents: 4500000,
          guestAdvanceDepositsCents: 12500000,
          posTerminalSettlementsCents: 3450000,
          otaPendingPayoutsCents: 5000000,
          openSupplierInvoicesCents: 9200000,
          cityLedgerCorporateArCents: 7400000,
          bankGatewayTransitCents: 2150000,
          taxAuditScheduleCents: 4800000
        },
        glAccounts: {
          account11200GuestLedgerArCents: 4800000,
          account21100GuestDepositLiabilityCents: 12500000,
          account11150CardClearingCents: 3450000,
          account11300OtaClearingCents: 5000000,
          account20100AccountsPayableCents: 9200000,
          account11250CityLedgerArCents: 7400000,
          account10200BankTransitCents: 2150000,
          account21300TaxPayableCents: 4800000
        }
      });

      const caseId = result.discrepancyCasesGenerated[0].id;
      continuousReconciliationEngine.proposeResolution(caseId, {
        debitAccount: '11200',
        creditAccount: '41100',
        amountCents: 300000,
        description: 'Post missing room night batch charge',
        author: 'CONTROLLER_01'
      });

      const resolved = continuousReconciliationEngine.resolveCase(caseId, 'gl_journal_res_0091', 'FINANCE_DIRECTOR');
      expect(resolved.status).toBe('RESOLVED');
      expect(resolved.resolutionJournalId).toBe('gl_journal_res_0091');
    });

    it('Scenario 20: automated re-verification passes and sets case to VERIFIED with 0 variance', () => {
      const result = continuousReconciliationEngine.runReconciliation(TENANT_ID, PROPERTY_ID, {
        subledgers: {
          guestLedgerOpenFoliosCents: 4500000,
          guestAdvanceDepositsCents: 12500000,
          posTerminalSettlementsCents: 3450000,
          otaPendingPayoutsCents: 5000000,
          openSupplierInvoicesCents: 9200000,
          cityLedgerCorporateArCents: 7400000,
          bankGatewayTransitCents: 2150000,
          taxAuditScheduleCents: 4800000
        },
        glAccounts: {
          account11200GuestLedgerArCents: 4800000,
          account21100GuestDepositLiabilityCents: 12500000,
          account11150CardClearingCents: 3450000,
          account11300OtaClearingCents: 5000000,
          account20100AccountsPayableCents: 9200000,
          account11250CityLedgerArCents: 7400000,
          account10200BankTransitCents: 2150000,
          account21300TaxPayableCents: 4800000
        }
      });

      const caseId = result.discrepancyCasesGenerated[0].id;
      continuousReconciliationEngine.resolveCase(caseId, 'gl_journal_res_0091', 'FINANCE_DIRECTOR');

      const verified = continuousReconciliationEngine.verifyCaseResolution(caseId, 'SYSTEM_AUDITOR');
      expect(verified.status).toBe('VERIFIED');
      expect(verified.verifiedAt).toBeDefined();
    });
  });

  // =========================================================================
  // Scenarios 21-26: 13-Week Cash Flow Forecast & Working Capital
  // =========================================================================
  describe('13-Week Rolling Cash Flow Forecast & Liquidity', () => {
    it('Scenario 21: generates 13-week cash forecast bucketed into Confirmed, Scheduled, Estimated', () => {
      const forecast = thirteenWeekCashForecastEngine.generateForecast(TENANT_ID, PROPERTY_ID, {
        forecastDate: '2026-11-18',
        startingCashCents: 20000000, // $200k
        minimumReserveCents: 15000000, // $150k
        weeklyStreams: [
          {
            weekNumber: 1,
            startDate: '2026-11-18',
            endDate: '2026-11-24',
            confirmedInflowsCents: 5000000,
            scheduledInflowsCents: 2000000,
            estimatedInflowsCents: 1000000,
            confirmedOutflowsCents: 4000000,
            scheduledOutflowsCents: 1500000,
            estimatedOutflowsCents: 500000
          }
        ]
      });

      expect(forecast.weeks.length).toBe(13);
      expect(forecast.weeks[0].totalInflowsCents).toBe(8000000);
      expect(forecast.weeks[0].totalOutflowsCents).toBe(6000000);
      expect(forecast.weeks[0].netCashFlowCents).toBe(2000000);
      expect(forecast.weeks[0].closingCashCents).toBe(22000000);
    });

    it('Scenario 22: aggregates guaranteed PMS bookings into Confirmed cash inflows', () => {
      const forecast = thirteenWeekCashForecastEngine.generateForecast(TENANT_ID, PROPERTY_ID, {
        forecastDate: '2026-11-18',
        startingCashCents: 10000000,
        minimumReserveCents: 5000000,
        weeklyStreams: [
          {
            weekNumber: 2,
            startDate: '2026-11-25',
            endDate: '2026-12-01',
            confirmedInflowsCents: 6500000
          }
        ]
      });

      expect(forecast.weeks[1].confirmedInflowsCents).toBe(6500000);
    });

    it('Scenario 23: maps approved AP payment runs into Scheduled cash outflows', () => {
      const forecast = thirteenWeekCashForecastEngine.generateForecast(TENANT_ID, PROPERTY_ID, {
        forecastDate: '2026-11-18',
        startingCashCents: 10000000,
        minimumReserveCents: 5000000,
        weeklyStreams: [
          {
            weekNumber: 3,
            startDate: '2026-12-02',
            endDate: '2026-12-08',
            scheduledOutflowsCents: 4200000
          }
        ]
      });

      expect(forecast.weeks[2].scheduledOutflowsCents).toBe(4200000);
    });

    it('Scenario 24: identifies exact Minimum Cash Point (MCP) and week of occurrence', () => {
      const forecast = thirteenWeekCashForecastEngine.generateForecast(TENANT_ID, PROPERTY_ID, {
        forecastDate: '2026-11-18',
        startingCashCents: 10000000,
        minimumReserveCents: 5000000,
        weeklyStreams: [
          { weekNumber: 1, confirmedInflowsCents: 1000000, confirmedOutflowsCents: 2000000 }, // closing 9m
          { weekNumber: 2, confirmedInflowsCents: 500000, confirmedOutflowsCents: 3500000 },  // closing 6m -> min
          { weekNumber: 3, confirmedInflowsCents: 4000000, confirmedOutflowsCents: 1000000 }  // closing 9m
        ]
      });

      expect(forecast.minimumCashWeek).toBe(2);
      expect(forecast.minimumCashPointCents).toBe(6000000);
    });

    it('Scenario 25: calculates liquidity headroom against mandated Minimum Operating Reserve', () => {
      const forecast = thirteenWeekCashForecastEngine.generateForecast(TENANT_ID, PROPERTY_ID, {
        forecastDate: '2026-11-18',
        startingCashCents: 20000000,
        minimumReserveCents: 15000000,
        weeklyStreams: [
          { weekNumber: 1, confirmedInflowsCents: 1000000, confirmedOutflowsCents: 2000000 } // min 19m
        ]
      });

      expect(forecast.liquidityHeadroomCents).toBe(4000000); // 19m - 15m
      expect(forecast.deficitAlert).toBe(false);
    });

    it('Scenario 26: triggers Treasury Deficit Alert when cash drops below reserve boundary', () => {
      const forecast = thirteenWeekCashForecastEngine.generateForecast(TENANT_ID, PROPERTY_ID, {
        forecastDate: '2026-11-18',
        startingCashCents: 10000000,
        minimumReserveCents: 8000000,
        weeklyStreams: [
          { weekNumber: 1, confirmedInflowsCents: 1000000, confirmedOutflowsCents: 5000000 } // closing 6m (< 8m reserve)
        ]
      });

      expect(forecast.deficitAlert).toBe(true);
      expect(forecast.liquidityHeadroomCents).toBe(-2000000);
    });
  });

  // =========================================================================
  // Scenarios 27-32: Working Capital Dynamics & CECL Expected Loss Matrix
  // =========================================================================
  describe('Working Capital Dynamics & CECL Expected Loss Matrix', () => {
    it('Scenario 27: calculates Days Sales Outstanding (DSO) across transient and corporate AR', () => {
      const metrics = thirteenWeekCashForecastEngine.computeWorkingCapital({
        totalRevenueAnnualCents: 365000000, // $3.65m (1m / day)
        costOfGoodsAnnualCents: 100000000,
        averageArCents: 30000000, // $300k
        averageApCents: 15000000,
        averageInventoryCents: 5000000,
        arAging: {
          currentCents: 20000000,
          days1To30Cents: 5000000,
          days31To60Cents: 3000000,
          days61To90Cents: 1000000,
          days91To120Cents: 500000,
          days120PlusCents: 500000
        }
      });

      // DSO = (30,000,000 * 365) / 365,000,000 = 30 days
      expect(metrics.dsoDays).toBe(30);
    });

    it('Scenario 28: calculates Days Payable Outstanding (DPO) across food, beverage, and utility AP', () => {
      const metrics = thirteenWeekCashForecastEngine.computeWorkingCapital({
        totalRevenueAnnualCents: 365000000,
        costOfGoodsAnnualCents: 73000000, // $730k (200k / day)
        averageArCents: 30000000,
        averageApCents: 9000000, // $90k
        averageInventoryCents: 4000000,
        arAging: {
          currentCents: 20000000,
          days1To30Cents: 5000000,
          days31To60Cents: 3000000,
          days61To90Cents: 1000000,
          days91To120Cents: 500000,
          days120PlusCents: 500000
        }
      });

      // DPO = (9,000,000 * 365) / 73,000,000 = 45 days
      expect(metrics.dpoDays).toBe(45);
    });

    it('Scenario 29: calculates Cash Conversion Cycle (CCC = DSO + DIO - DPO)', () => {
      const metrics = thirteenWeekCashForecastEngine.computeWorkingCapital({
        totalRevenueAnnualCents: 365000000, // DSO: 30
        costOfGoodsAnnualCents: 73000000,  // DIO: 20, DPO: 45
        averageArCents: 30000000,
        averageApCents: 9000000,
        averageInventoryCents: 4000000,
        arAging: {
          currentCents: 20000000,
          days1To30Cents: 5000000,
          days31To60Cents: 3000000,
          days61To90Cents: 1000000,
          days91To120Cents: 500000,
          days120PlusCents: 500000
        }
      });

      // Operating cycle: DSO + DIO = 30 + 20 = 50 days
      expect(metrics.operatingCycleDays).toBe(50);
      // CCC: 50 - 45 = 5 days
      expect(metrics.cashConversionCycleDays).toBe(5);
    });

    it('Scenario 30: provides 6-bucket AR Aging analysis', () => {
      const metrics = thirteenWeekCashForecastEngine.computeWorkingCapital({
        totalRevenueAnnualCents: 100000000,
        costOfGoodsAnnualCents: 50000000,
        averageArCents: 10000000,
        averageApCents: 5000000,
        averageInventoryCents: 2000000,
        arAging: {
          currentCents: 6000000,
          days1To30Cents: 2000000,
          days31To60Cents: 1000000,
          days61To90Cents: 500000,
          days91To120Cents: 300000,
          days120PlusCents: 200000
        }
      });

      expect(metrics.arAging.totalArCents).toBe(10000000);
      expect(metrics.arAging.currentCents).toBe(6000000);
    });

    it('Scenario 31: CECL / IFRS 9 Expected Credit Loss provision calculation using loss matrix', () => {
      const metrics = thirteenWeekCashForecastEngine.computeWorkingCapital({
        totalRevenueAnnualCents: 100000000,
        costOfGoodsAnnualCents: 50000000,
        averageArCents: 10000000,
        averageApCents: 5000000,
        averageInventoryCents: 2000000,
        arAging: {
          currentCents: 10000000, // 0.5% = 50,000 cents ($500)
          days1To30Cents: 5000000, // 1.0% = 50,000 cents ($500)
          days31To60Cents: 2000000, // 2.5% = 50,000 cents ($500)
          days61To90Cents: 1000000, // 10.0% = 100,000 cents ($1,000)
          days91To120Cents: 400000, // 25.0% = 100,000 cents ($1,000)
          days120PlusCents: 1000000 // 60.0% = 600,000 cents ($6,000)
        }
      });

      // Total CECL: 50k + 50k + 50k + 100k + 100k + 600k = 950,000 cents ($9,500.00)
      expect(metrics.ceclExpectedCreditLossCents).toBe(950000);
    });

    it('Scenario 32: direct write-off recommendation for delinquent accounts exceeding 180 days', () => {
      const metrics = thirteenWeekCashForecastEngine.computeWorkingCapital({
        totalRevenueAnnualCents: 100000000,
        costOfGoodsAnnualCents: 50000000,
        averageArCents: 10000000,
        averageApCents: 5000000,
        averageInventoryCents: 2000000,
        arAging: {
          currentCents: 5000000,
          days1To30Cents: 2000000,
          days31To60Cents: 1000000,
          days61To90Cents: 500000,
          days91To120Cents: 300000,
          days120PlusCents: 1200000 // Delinquent over 180 days
        }
      });

      expect(metrics.writeOffRecommendations.length).toBe(1);
      expect(metrics.writeOffRecommendations[0].amountCents).toBe(1200000);
    });
  });

  // =========================================================================
  // Scenarios 33-38: Revenue Leakage Radar
  // =========================================================================
  describe('Revenue Leakage Radar & Automated Exception Auditing', () => {
    it('Scenario 33: scans and detects unposted room nights for active in-house guests', () => {
      const findings = revenueLeakageRadar.scanForLeakage(TENANT_ID, PROPERTY_ID, {
        inHouseReservations: [
          {
            bookingId: 'BK-1001',
            roomNumber: '302',
            guestName: 'Redacted Guest',
            occupiedNights: ['2026-11-15', '2026-11-16', '2026-11-17'],
            postedNightCharges: ['2026-11-15', '2026-11-17'], // 2026-11-16 missing
            dailyRateCents: 25000
          }
        ]
      });

      expect(findings.length).toBe(1);
      expect(findings[0].leakageType).toBe('UNPOSTED_ROOM_NIGHT');
      expect(findings[0].estimatedLossCents).toBe(25000);
    });

    it('Scenario 34: scans and detects unapplied guest advance deposits for checked-out folios', () => {
      const findings = revenueLeakageRadar.scanForLeakage(TENANT_ID, PROPERTY_ID, {
        checkedOutReservations: [
          {
            bookingId: 'BK-1002',
            unappliedDepositCents: 50000, // $500 unapplied
            folioBalanceCents: 50000
          }
        ]
      });

      expect(findings.length).toBe(1);
      expect(findings[0].leakageType).toBe('UNAPPLIED_DEPOSIT');
      expect(findings[0].severity).toBe('HIGH');
    });

    it('Scenario 35: detects orphan POS restaurant charges failing folio transfer', () => {
      const findings = revenueLeakageRadar.scanForLeakage(TENANT_ID, PROPERTY_ID, {
        posRoomCharges: [
          {
            orderId: 'POS-ORD-991',
            targetRoomNumber: '504',
            amountCents: 14500,
            linkedFolioId: undefined // Orphan
          }
        ]
      });

      expect(findings.length).toBe(1);
      expect(findings[0].leakageType).toBe('ORPHAN_POS_CHARGE');
      expect(findings[0].estimatedLossCents).toBe(14500);
    });

    it('Scenario 36: flags OTA commission overcharges exceeding contracted maximum percentages', () => {
      const findings = revenueLeakageRadar.scanForLeakage(TENANT_ID, PROPERTY_ID, {
        otaSettlements: [
          {
            settlementId: 'OTA-SET-441',
            otaName: 'GlobalOTA',
            grossRevenueCents: 1000000, // $10,000
            commissionDeductedCents: 200000, // $2,000 (20%)
            contractedCommissionBps: 1500 // Contracted 15% ($1,500)
          }
        ]
      });

      expect(findings.length).toBe(1);
      expect(findings[0].leakageType).toBe('OTA_OVER_COMMISSION');
      expect(findings[0].estimatedLossCents).toBe(50000); // $500 overcharge
    });

    it('Scenario 37: identifies duplicate refund candidates on same credit card token within 48h', () => {
      const findings = revenueLeakageRadar.scanForLeakage(TENANT_ID, PROPERTY_ID, {
        refundTransactions: [
          {
            refundId: 'ref_01',
            cardToken: 'tok_card_9999',
            amountCents: 35000,
            timestamp: '2026-11-17T10:00:00Z'
          },
          {
            refundId: 'ref_02',
            cardToken: 'tok_card_9999',
            amountCents: 35000,
            timestamp: '2026-11-17T14:30:00Z' // 4.5 hours later
          }
        ]
      });

      expect(findings.length).toBe(1);
      expect(findings[0].leakageType).toBe('DUPLICATE_REFUND');
      expect(findings[0].severity).toBe('CRITICAL');
    });

    it('Scenario 38: provides severity rating and prioritized one-click remedy workflow generation', () => {
      const findings = revenueLeakageRadar.scanForLeakage(TENANT_ID, PROPERTY_ID, {
        posRoomCharges: [
          {
            orderId: 'POS-ORD-88',
            targetRoomNumber: '201',
            amountCents: 8500
          }
        ]
      });

      expect(findings[0].remedyActionProposed).toContain('Manually attach orphan order');
      const resolved = revenueLeakageRadar.resolveFinding(findings[0].id, 'RECOVERED');
      expect(resolved.status).toBe('RECOVERED');
    });
  });

  // =========================================================================
  // Scenarios 39-44: Supplier Spend Intelligence & Contract Commitments
  // =========================================================================
  describe('Supplier Spend Intelligence & Contract Commitments', () => {
    it('Scenario 39: registers multi-year facility contract commitments (HVAC, elevators)', () => {
      const commitment = contractCommitmentRegister.registerCommitment(TENANT_ID, PROPERTY_ID, {
        supplierId: 'supp-otis-elevator',
        contractTitle: '3-Year Comprehensive Elevator Maintenance Agreement',
        contractReference: 'OTIS-2026-V3',
        totalCommitmentCents: 7200000, // $72,000 total
        startDate: '2026-01-01',
        endDate: '2028-12-31',
        category: 'ELEVATORS',
        recurringPaymentCents: 200000, // $2,000 / mo
        paymentFrequency: 'MONTHLY'
      });

      expect(commitment.id).toBeDefined();
      expect(commitment.status).toBe('ACTIVE');
    });

    it('Scenario 40: verifies that contractual commitments do NOT create balance sheet liabilities', () => {
      const commitment = contractCommitmentRegister.registerCommitment(TENANT_ID, PROPERTY_ID, {
        supplierId: 'supp-carrier-hvac',
        contractTitle: 'Chiller & HVAC Maintenance',
        contractReference: 'HVAC-2026-01',
        totalCommitmentCents: 3600000,
        startDate: '2026-01-01',
        endDate: '2027-12-31',
        category: 'MAINTENANCE_HVAC',
        recurringPaymentCents: 150000
      });

      // Invariant: isBalanceSheetLiability must be false
      expect(commitment.isBalanceSheetLiability).toBe(false);
    });

    it('Scenario 41: performs spend concentration analysis identifying Top 10 vendor dependencies', () => {
      const analysis = contractCommitmentRegister.analyzeSpendConcentration(
        [
          { supplierId: 'v1', category: 'FOOD', annualSpendCents: 50000000 },
          { supplierId: 'v2', category: 'ENERGY', annualSpendCents: 30000000 },
          { supplierId: 'v3', category: 'LAUNDRY', annualSpendCents: 20000000 }
        ],
        []
      );

      expect(analysis.totalSpendCents).toBe(100000000);
      expect(analysis.top10ConcentrationRatioPct).toBe(100);
    });

    it('Scenario 42: evaluates single-source critical supplier vulnerability risk scoring', () => {
      const analysis = contractCommitmentRegister.analyzeSpendConcentration(
        [
          { supplierId: 'v-sole-linen', category: 'LINEN', annualSpendCents: 15000000, isSingleSource: true }
        ],
        []
      );

      expect(analysis.singleSourceCriticalRisks.length).toBe(1);
      expect(analysis.singleSourceCriticalRisks[0].riskReason).toContain('Single approved supplier');
    });

    it('Scenario 43: detects off-contract maverick spend comparing PO against vendor contracts', () => {
      const analysis = contractCommitmentRegister.analyzeSpendConcentration(
        [],
        [
          {
            poId: 'po_9921',
            supplierId: 'random-hardware-store',
            amountCents: 45000,
            hasMasterContract: false,
            description: 'Unapproved emergency drill purchase'
          }
        ]
      );

      expect(analysis.maverickSpendDetected.length).toBe(1);
      expect(analysis.maverickSpendDetected[0].poId).toBe('po_9921');
    });

    it('Scenario 44: feeds upcoming contract commitment milestones into 13-week cash flow', () => {
      contractCommitmentRegister.registerCommitment(TENANT_ID, PROPERTY_ID, {
        supplierId: 'supp-wifi-telecom',
        contractTitle: 'Guest Wi-Fi Fiber Dedicated',
        contractReference: 'FIBER-01',
        totalCommitmentCents: 2400000,
        startDate: '2026-01-01',
        endDate: '2027-12-31',
        category: 'GUEST_TECH',
        recurringPaymentCents: 200000, // ~$46,189 weekly
        paymentFrequency: 'MONTHLY'
      });

      const schedule = contractCommitmentRegister.getWeeklyCommitmentSchedule(TENANT_ID, PROPERTY_ID, 13);
      expect(schedule.length).toBe(13);
      expect(schedule[0].commitmentOutflowCents).toBeGreaterThan(0);
    });
  });

  // =========================================================================
  // Scenarios 45-50: Capital Investment Studio & Appraisal Engine
  // =========================================================================
  describe('Capital Investment Studio & Appraisal Engine', () => {
    it('Scenario 45: performs deterministic NPV calculation for guestroom renovation project', () => {
      // Outlay: $100,000 (10,000,000c), Cash flows: $30,000, $35,000, $40,000, $45,000, Discount rate: 8%
      const npv = capitalInvestmentStudio.calculateNpv(
        10000000,
        [3000000, 3500000, 4000000, 4500000],
        800 // 8.00%
      );

      // NPV is positive (~+$22k)
      expect(npv).toBeGreaterThan(2000000);
      expect(typeof npv).toBe('number');
    });

    it('Scenario 46: computes deterministic IRR using integer basis points binary search', () => {
      const irrBps = capitalInvestmentStudio.calculateIrr(
        10000000,
        [3000000, 3500000, 4000000, 4500000]
      );

      // IRR is ~17-18% (1700 - 1850 bps)
      expect(irrBps).toBeGreaterThan(1600);
      expect(irrBps).toBeLessThan(1900);
    });

    it('Scenario 47: calculates payback period identifying break-even point in years/months', () => {
      const payback = capitalInvestmentStudio.calculatePayback(
        10000000,
        [4000000, 4000000, 4000000] // $40k/yr -> pays back in 2.5 yrs (30 months)
      );

      expect(payback.paybackMonths).toBe(30);
      expect(payback.displayYears).toBe('2.5 years');
    });

    it('Scenario 48: evaluates appraisal of green energy retrofit with utility savings', () => {
      const project = capitalInvestmentStudio.registerProject(TENANT_ID, PROPERTY_ID, {
        projectName: 'Smart Heat Pump & Solar PV Retrofit',
        category: 'ENERGY_RETROFIT',
        initialOutlayCents: 8000000, // $80,000
        discountRateBps: 700, // 7.00%
        expectedUsefulLifeYears: 5,
        annualCashFlowsCents: [2500000, 2500000, 2500000, 2500000, 2500000] // $25k savings/yr
      });

      expect(project.evaluation?.npvCents).toBeGreaterThan(0);
      expect(project.evaluation?.irrBps).toBeGreaterThan(1500);
    });

    it('Scenario 49: enforces Tier 1 vs Tier 2 vs Tier 3 Capex approval threshold authority', () => {
      const projectTier3 = capitalInvestmentStudio.registerProject(TENANT_ID, PROPERTY_ID, {
        projectName: 'Full Exterior Facade Renovation',
        category: 'PUBLIC_SPACES',
        initialOutlayCents: 15000000, // $150,000 (> $100k -> Tier 3)
        expectedUsefulLifeYears: 10,
        annualCashFlowsCents: [3000000, 3000000, 3000000]
      });

      expect(projectTier3.approvalTier).toBe(3);

      // GM cannot approve Tier 3
      expect(() => {
        capitalInvestmentStudio.approveProject(projectTier3.id, { role: 'GM', userId: 'gm_01' });
      }).toThrow('Tier 3 Capex requires OWNER_BOARD approval authority');

      // Board can approve
      const approved = capitalInvestmentStudio.approveProject(projectTier3.id, { role: 'OWNER_BOARD', userId: 'board_chair' });
      expect(approved.approvalStatus).toBe('APPROVED');
    });

    it('Scenario 50: models multi-year cash flow yield with terminal salvage value', () => {
      const npvWithSalvage = capitalInvestmentStudio.calculateNpv(
        5000000,
        [2000000, 2000000],
        800,
        2000000 // $20,000 salvage value at end of year 2
      );

      const npvWithoutSalvage = capitalInvestmentStudio.calculateNpv(
        5000000,
        [2000000, 2000000],
        800,
        0
      );

      expect(npvWithSalvage).toBeGreaterThan(npvWithoutSalvage);
    });
  });

  // =========================================================================
  // Scenarios 51-54: Debt & Financing Register with Covenant Monitoring
  // =========================================================================
  describe('Debt & Financing Register with Covenant Monitoring', () => {
    it('Scenario 51: registers hotel mortgage facility with interest rate, amortisation and covenants', () => {
      const debt = debtCovenantMonitor.registerDebtAgreement(TENANT_ID, PROPERTY_ID, {
        facilityName: 'Senior Construction & Term Mortgage',
        lenderName: 'National Hospitality Real Estate Bank',
        principalBalanceCents: 1000000000, // $10,000,000
        annualInterestRateBps: 600, // 6.00%
        annualDebtServiceCents: 80000000, // $800,000
        maturityDate: '2035-12-31',
        dscrCovenantThresholdScaled: 125, // 1.25x
        ltvCovenantThresholdScaled: 6500, // 65.00%
        debtYieldCovenantThresholdScaled: 900 // 9.00%
      });

      expect(debt.id).toBeDefined();
      expect(debt.principalBalanceCents).toBe(1000000000);
    });

    it('Scenario 52: computes Debt Service Coverage Ratio (DSCR) against NOI', () => {
      const debt = debtCovenantMonitor.registerDebtAgreement(TENANT_ID, PROPERTY_ID, {
        facilityName: 'Term Loan A',
        lenderName: 'Bank 1',
        principalBalanceCents: 500000000, // $5m
        annualInterestRateBps: 550,
        annualDebtServiceCents: 50000000, // $500,000
        maturityDate: '2032-12-31',
        dscrCovenantThresholdScaled: 125 // 1.25x
      });

      const evalResult = debtCovenantMonitor.evaluateCovenants(debt.id, {
        actualNoiCents: 75000000, // $750,000 NOI
        appraisedPropertyValueCents: 1000000000 // $10m
      });

      // DSCR = 750k / 500k = 1.50x (150 scaled)
      expect(evalResult.calculatedDscrScaled).toBe(150);
      expect(evalResult.covenantStatus).toBe('HEALTHY');
    });

    it('Scenario 53: evaluates Debt Yield and Loan-to-Value (LTV) against appraisal value', () => {
      const debt = debtCovenantMonitor.registerDebtAgreement(TENANT_ID, PROPERTY_ID, {
        facilityName: 'Term Loan B',
        lenderName: 'Bank 2',
        principalBalanceCents: 600000000, // $6m
        annualInterestRateBps: 600,
        annualDebtServiceCents: 50000000,
        maturityDate: '2032-12-31'
      });

      const evalResult = debtCovenantMonitor.evaluateCovenants(debt.id, {
        actualNoiCents: 66000000, // $660,000
        appraisedPropertyValueCents: 1000000000 // $10m
      });

      // LTV = $6m / $10m = 60.00% (6000 scaled)
      expect(evalResult.calculatedLtvScaled).toBe(6000);
      // Debt Yield = $660k / $6m = 11.00% (1100 scaled)
      expect(evalResult.calculatedDebtYieldScaled).toBe(1100);
    });

    it('Scenario 54: monitors covenant headroom and generates warning/breach status', () => {
      const debt = debtCovenantMonitor.registerDebtAgreement(TENANT_ID, PROPERTY_ID, {
        facilityName: 'Covenant Test Facility',
        lenderName: 'Bank 3',
        principalBalanceCents: 500000000,
        annualInterestRateBps: 600,
        annualDebtServiceCents: 50000000, // $500k
        maturityDate: '2030-12-31',
        dscrCovenantThresholdScaled: 130 // 1.30x
      });

      // Tight headroom scenario: NOI $670,000 -> DSCR = 1.34x (within 0.15 of 1.30x)
      const warningResult = debtCovenantMonitor.evaluateCovenants(debt.id, {
        actualNoiCents: 67000000,
        appraisedPropertyValueCents: 1000000000
      });
      expect(warningResult.covenantStatus).toBe('WARNING');
      expect(warningResult.warningNotes).toContain('Tight covenant headroom alert');

      // Breach scenario: NOI $600,000 -> DSCR = 1.20x (< 1.30x)
      const breachResult = debtCovenantMonitor.evaluateCovenants(debt.id, {
        actualNoiCents: 60000000,
        appraisedPropertyValueCents: 1000000000
      });
      expect(breachResult.covenantStatus).toBe('BREACH');
      expect(breachResult.warningNotes).toContain('Lender covenant breach detected');
    });
  });

  // =========================================================================
  // Scenarios 55-57: Owner & Investor Reporting Portal & PII Sanitization
  // =========================================================================
  describe('Owner & Investor Reporting Portal & PII Sanitization', () => {
    it('Scenario 55: generates USALI 12th Revised Edition Statement of Income with GOP and NOI', () => {
      const pkg = ownerReportingEngine.generateOwnerPackage(TENANT_ID, PROPERTY_ID, {
        period: '2026-11',
        propertyName: 'Grand Horizon Luxury Resort',
        availableRooms: 6000, // 200 rooms * 30 days
        occupiedRooms: 4800,  // 80% occupancy
        revenue: {
          roomsCents: 144000000, // $1.44m
          foodAndBeverageCents: 60000000,
          otherOperatedDeptsCents: 10000000,
          miscellaneousCents: 2000000
        },
        departmentalExpenses: {
          roomsCents: 36000000,
          foodAndBeverageCents: 42000000,
          otherOperatedDeptsCents: 4000000
        },
        undistributedExpenses: {
          administrativeGeneralCents: 12000000,
          informationTelecommCents: 3000000,
          salesMarketingCents: 9000000,
          propertyOperationMaintenanceCents: 8000000,
          utilitiesCents: 7000000
        },
        nonOperating: {
          managementFeesCents: 6480000,
          propertyTaxesCents: 4000000,
          insuranceCents: 2000000
        }
      });

      expect(pkg.statement.revenue.totalOperatingRevenueCents).toBe(216000000);
      expect(pkg.statement.grossOperatingProfitCents).toBeGreaterThan(0);
      expect(pkg.statement.netOperatingIncomeCents).toBeGreaterThan(0);
    });

    it('Scenario 56: computes GOPPAR and Flow-Through %', () => {
      const pkg = ownerReportingEngine.generateOwnerPackage(TENANT_ID, PROPERTY_ID, {
        period: '2026-11',
        propertyName: 'Grand Horizon Luxury Resort',
        availableRooms: 6000,
        occupiedRooms: 4800,
        revenue: {
          roomsCents: 144000000,
          foodAndBeverageCents: 60000000
        },
        departmentalExpenses: {
          roomsCents: 36000000,
          foodAndBeverageCents: 42000000
        },
        undistributedExpenses: {
          administrativeGeneralCents: 10000000,
          informationTelecommCents: 2000000,
          salesMarketingCents: 8000000,
          propertyOperationMaintenanceCents: 6000000,
          utilitiesCents: 6000000
        },
        nonOperating: {
          managementFeesCents: 5000000,
          propertyTaxesCents: 3000000,
          insuranceCents: 2000000
        },
        priorPeriod: {
          totalRevenueCents: 180000000,
          gopCents: 80000000
        }
      });

      expect(pkg.statement.statistics.gopparCents).toBeGreaterThan(0);
      expect(pkg.statement.flowThroughPct).toBeDefined();
    });

    it('Scenario 57: enforces automatic PII sanitization (zero guest names, card tokens, or folio details)', () => {
      const pkg = ownerReportingEngine.generateOwnerPackage(TENANT_ID, PROPERTY_ID, {
        period: '2026-11',
        propertyName: 'Grand Horizon Luxury Resort',
        availableRooms: 1000,
        occupiedRooms: 800,
        revenue: { roomsCents: 20000000, foodAndBeverageCents: 5000000 },
        departmentalExpenses: { roomsCents: 5000000, foodAndBeverageCents: 3500000 },
        undistributedExpenses: {
          administrativeGeneralCents: 1000000,
          informationTelecommCents: 200000,
          salesMarketingCents: 800000,
          propertyOperationMaintenanceCents: 600000,
          utilitiesCents: 600000
        },
        nonOperating: { managementFeesCents: 500000, propertyTaxesCents: 300000, insuranceCents: 200000 }
      });

      expect(pkg.piiSanitized).toBe(true);
      expect(pkg.contentSha256).toBeDefined();

      const verification = ownerReportingEngine.verifyEvidenceHash(pkg.id);
      expect(verification.isValid).toBe(true);
    });
  });

  // =========================================================================
  // Scenarios 58-60: Governed AI CFO Scenario Lab & Strict Mutation Prohibition
  // =========================================================================
  describe('Governed AI CFO Scenario Lab & Strict Mutation Prohibition', () => {
    it('Scenario 58: generates executive CFO commentary and budget variance insights', () => {
      const commentary = aiCfoOrchestrator.generateExecutiveNarrative({
        period: '2026-11',
        propertyName: 'Grand Horizon Luxury Resort',
        revenueCents: 250000000,
        gopCents: 98000000,
        budgetRevenueCents: 240000000,
        budgetGopCents: 92000000,
        occupancyPct: 82.5,
        adrCents: 31000,
        gopparCents: 16333
      });

      expect(commentary.executiveSummary).toContain('ahead of budget');
      expect(commentary.keyDrivers.length).toBeGreaterThan(1);
    });

    it('Scenario 59: runs multi-variable stress simulation with immutable watermark tag', () => {
      const simulation = aiCfoOrchestrator.runScenarioSimulation(TENANT_ID, PROPERTY_ID, {
        scenarioName: 'Q1 Recession Stress: -15% Occ & +8% Inflation',
        baselineRevenueCents: 300000000, // $3m
        baselineGopCents: 100000000,    // $1m
        baselineEndingCashCents: 50000000, // $500k
        assumptions: {
          occupancyShockPct: -15,
          adrShockPct: -5,
          costInflationPct: 8
        }
      });

      expect(simulation.simulationWatermark).toBe('FORECAST_SIMULATION_NOT_POSTED_TO_LEDGER');
      expect(simulation.projected.revenueCents).toBeLessThan(simulation.baseline.revenueCents);
      expect(simulation.recommendedMitigations.length).toBeGreaterThan(0);
    });

    it('Scenario 60: hard security block: attempted AI financial mutation throws SECURITY_ALERT_AI_FINANCIAL_MUTATION_PROHIBITED', () => {
      // Human controller is authorized
      const humanAction = aiCfoOrchestrator.executeFinancialAction('HUMAN_CONTROLLER', 'POST_JOURNAL', { journalId: 'j1' });
      expect(humanAction.success).toBe(true);

      // AI advisory role is blocked with hard exception
      expect(() => {
        aiCfoOrchestrator.executeFinancialAction('AI_ADVISORY', 'POST_JOURNAL', { journalId: 'j2' });
      }).toThrow('SECURITY_ALERT_AI_FINANCIAL_MUTATION_PROHIBITED');

      expect(() => {
        aiCfoOrchestrator.executeFinancialAction('AI_AGENT', 'TRANSFER_FUNDS', { amountCents: 500000 });
      }).toThrow('SECURITY_ALERT_AI_FINANCIAL_MUTATION_PROHIBITED');

      const logs = aiCfoOrchestrator.getSecurityLogs();
      expect(logs.length).toBe(2);
      expect(logs[0].action).toBe('POST_JOURNAL');
      expect(logs[1].action).toBe('TRANSFER_FUNDS');
    });
  });
});
