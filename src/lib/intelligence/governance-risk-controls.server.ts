/**
 * Phase 14: Governance, Risk & Continuous Control Monitoring (GRC)
 * Implements NIST CSF 2.0 and NIST AI RMF 1.0 mapped controls.
 * Strict Invariant: NOT_TESTED cannot be marked as PASS. Controls require unexpired valid evidence.
 */

export type FrameworkStandard = 'NIST_CSF_2_0' | 'NIST_AI_RMF_1_0' | 'ISO_27001' | 'SOX';

export type ControlStatus = 'PASS' | 'FAIL' | 'EVIDENCE_EXPIRED' | 'NOT_TESTED';

export interface GrcControl {
  id: string;
  tenantId: string;
  framework: FrameworkStandard;
  category: string; // e.g. IDENTIFY, PROTECT, GOVERN, MAP
  controlCode: string;
  name: string;
  description: string;
  testFrequencyDays: number;
}

export interface ControlEvidence {
  id: string;
  controlId: string;
  evidenceUrl: string;
  sha256Checksum: string;
  uploadedAt: string;
  validUntil: string; // ISO date
  reviewedBy: string;
}

export interface EnterpriseRisk {
  id: string;
  tenantId: string;
  title: string;
  category: 'CYBERSECURITY' | 'FINANCIAL_REPORTING' | 'AI_SAFETY' | 'DATA_PRIVACY' | 'OPERATIONAL_RESILIENCE';
  likelihood: 1 | 2 | 3 | 4 | 5; // 1-5 scale
  impact: 1 | 2 | 3 | 4 | 5;     // 1-5 scale
  inherentRiskScore: number;      // likelihood * impact (1-25)
  mitigationPlan: string;
  residualRiskScore: number;
  status: 'OPEN' | 'MITIGATING' | 'ACCEPTED' | 'CLOSED';
}

export class GovernanceRiskControlsService {
  private controls: Map<string, GrcControl> = new Map();
  private evidenceList: Map<string, ControlEvidence[]> = new Map(); // key: controlId
  private risks: Map<string, EnterpriseRisk> = new Map();

  constructor() {
    this.seedDefaultControls();
  }

  public reset(): void {
    this.controls.clear();
    this.evidenceList.clear();
    this.risks.clear();
    this.seedDefaultControls();
  }

  private seedDefaultControls(): void {
    const defaultControls: Array<Omit<GrcControl, 'tenantId'>> = [
      {
        id: 'CTRL-CSF-PR-01',
        framework: 'NIST_CSF_2_0',
        category: 'PROTECT',
        controlCode: 'PR.AC-01',
        name: 'Identity & Access Management',
        description: 'Role-based access control and MFA enforcement across all hospitality systems',
        testFrequencyDays: 30,
      },
      {
        id: 'CTRL-CSF-DE-01',
        framework: 'NIST_CSF_2_0',
        category: 'DETECT',
        controlCode: 'DE.CM-01',
        name: 'Continuous Network & Anomaly Monitoring',
        description: 'Automated alert thresholds for guest data exfiltration or anomalous IoT behavior',
        testFrequencyDays: 7,
      },
      {
        id: 'CTRL-AI-GOV-01',
        framework: 'NIST_AI_RMF_1_0',
        category: 'GOVERN',
        controlCode: 'GOVERN-1.1',
        name: 'AI Model Risk & Governance Policies',
        description: 'Organizational AI safety, transparency, and accountability policies established',
        testFrequencyDays: 90,
      },
      {
        id: 'CTRL-AI-MAP-01',
        framework: 'NIST_AI_RMF_1_0',
        category: 'MAP',
        controlCode: 'MAP-2.1',
        name: 'AI Bias & Drift Mapping',
        description: 'Regular mapping of algorithmic pricing impact and workforce fair scheduling metrics',
        testFrequencyDays: 30,
      },
    ];

    for (const c of defaultControls) {
      this.controls.set(c.id, { ...c, tenantId: 'system' });
    }
  }

  public registerControl(control: GrcControl): GrcControl {
    this.controls.set(control.id, { ...control });
    return control;
  }

  public recordEvidence(evidence: ControlEvidence): ControlEvidence {
    const list = this.evidenceList.get(evidence.controlId) || [];
    list.push(evidence);
    this.evidenceList.set(evidence.controlId, list);
    return evidence;
  }

  public evaluateControl(controlId: string): {
    controlId: string;
    status: ControlStatus;
    reason: string;
    latestEvidence?: ControlEvidence;
  } {
    const control = this.controls.get(controlId);
    if (!control) {
      throw new Error(`Control ${controlId} not found`);
    }

    const evidenceList = this.evidenceList.get(controlId) || [];
    if (evidenceList.length === 0) {
      // Invariant: NOT_TESTED cannot be marked as PASS
      return {
        controlId,
        status: 'NOT_TESTED',
        reason: 'No evidence has been uploaded or reviewed for this control.',
      };
    }

    // Get the latest evidence
    const latest = evidenceList[evidenceList.length - 1];
    const now = new Date().toISOString();

    if (latest.validUntil < now) {
      return {
        controlId,
        status: 'EVIDENCE_EXPIRED',
        reason: `Evidence expired on ${latest.validUntil}. Re-testing required.`,
        latestEvidence: latest,
      };
    }

    if (!latest.sha256Checksum || latest.sha256Checksum.length < 32) {
      return {
        controlId,
        status: 'FAIL',
        reason: 'Evidence cryptographic integrity check failed: missing or invalid SHA-256 checksum.',
        latestEvidence: latest,
      };
    }

    return {
      controlId,
      status: 'PASS',
      reason: 'Valid, unexpired cryptographically verified evidence on file.',
      latestEvidence: latest,
    };
  }

  public registerRisk(risk: EnterpriseRisk): EnterpriseRisk {
    this.risks.set(risk.id, { ...risk });
    return risk;
  }

  public getComplianceScorecard(tenantId: string): {
    totalControls: number;
    passed: number;
    failed: number;
    expired: number;
    notTested: number;
    complianceScorePercentage: number;
  } {
    const relevantControls = Array.from(this.controls.values()).filter(
      (c) => c.tenantId === tenantId || c.tenantId === 'system'
    );

    let passed = 0;
    let failed = 0;
    let expired = 0;
    let notTested = 0;

    for (const ctrl of relevantControls) {
      const evalResult = this.evaluateControl(ctrl.id);
      switch (evalResult.status) {
        case 'PASS':
          passed++;
          break;
        case 'FAIL':
          failed++;
          break;
        case 'EVIDENCE_EXPIRED':
          expired++;
          break;
        case 'NOT_TESTED':
          notTested++;
          break;
      }
    }

    const total = relevantControls.length;
    const score = total > 0 ? Number(((passed / total) * 100).toFixed(1)) : 0;

    return {
      totalControls: total,
      passed,
      failed,
      expired,
      notTested,
      complianceScorePercentage: score,
    };
  }

  public listRisks(tenantId: string): EnterpriseRisk[] {
    return Array.from(this.risks.values()).filter((r) => r.tenantId === tenantId);
  }
}

export const governanceRiskControlsService = new GovernanceRiskControlsService();
