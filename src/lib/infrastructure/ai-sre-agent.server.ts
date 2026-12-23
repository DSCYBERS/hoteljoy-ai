// AI HOTEL OS — PHASE 6
// AI SRE Platform & Reliability Agent Catalog with Strict Authority Boundaries

export type SreAgentRole =
  | 'InfrastructureSupervisorAgent'
  | 'DatabaseHealthAgent'
  | 'OTAReliabilityAgent'
  | 'SecurityTriageAgent'
  | 'PerformanceAnalystAgent'
  | 'RecoveryAdvisorAgent';

export interface SreAgentDescriptor {
  role: SreAgentRole;
  description: string;
  allowedActions: string[];
  restrictedActions: string[];
}

export const SRE_AGENTS_CATALOG: Record<SreAgentRole, SreAgentDescriptor> = {
  InfrastructureSupervisorAgent: {
    role: 'InfrastructureSupervisorAgent',
    description: 'Monitors container lifecycle, node memory/CPU pressure, and liveness probes.',
    allowedActions: ['readNodeMetrics', 'checkLivenessProbes', 'summarizeServiceHealth'],
    restrictedActions: ['executeShellCommand', 'terminateHostInstance', 'alterNetworkPolicies'],
  },
  DatabaseHealthAgent: {
    role: 'DatabaseHealthAgent',
    description: 'Analyzes PostgreSQL connection pool saturation, transaction locks, and replication lag.',
    allowedActions: ['readReplicationLag', 'inspectConnectionPool', 'suggestQueryIndex'],
    restrictedActions: ['dropDatabase', 'truncateTable', 'promoteStandbyAutonomously'],
  },
  OTAReliabilityAgent: {
    role: 'OTAReliabilityAgent',
    description: 'Correlates OTA ARI sync delays, rate parity disparities, and channel API timeouts.',
    allowedActions: ['readOtaChannelHealth', 'correlateSyncLatency', 'proposeReconciliationPlan'],
    restrictedActions: ['alterChannelCredentials', 'forceSyncWithoutRateLimit'],
  },
  SecurityTriageAgent: {
    role: 'SecurityTriageAgent',
    description: 'Investigates authentication anomalies, BOLA query spikes, and credential leaks.',
    allowedActions: ['correlateSecurityLogs', 'summarizeThreatVectors', 'draftIncidentReport'],
    restrictedActions: ['exportDecryptedSecrets', 'bypassDualCustodyApprovals', 'wipeAuditLogs'],
  },
  PerformanceAnalystAgent: {
    role: 'PerformanceAnalystAgent',
    description: 'Diagnoses API latency regressions, P99 outliers, and worker queue bottlenecks.',
    allowedActions: ['calculatePercentiles', 'analyzeTraceSpans', 'recommendWorkerConcurrency'],
    restrictedActions: ['alterProductionCode', 'modifySloTargets'],
  },
  RecoveryAdvisorAgent: {
    role: 'RecoveryAdvisorAgent',
    description: 'Verifies backup SHA-256 checksums and prepares disaster recovery drill runbooks.',
    allowedActions: ['verifyBackupIntegrity', 'calculatePitrTimeline', 'draftDrillReport'],
    restrictedActions: ['restoreProductionDatabase', 'deleteBackupArchive'],
  },
};

export interface RemediationProposalRecord {
  id: string;
  agentRole: SreAgentRole;
  incidentId?: string;
  title: string;
  diagnosis: string;
  recommendedAction: string;
  riskLevel: 'LOW' | 'MEDIUM' | 'HIGH';
  status: 'PENDING_REVIEW' | 'APPROVED' | 'REJECTED';
  proposedAt: string;
}

export class AiSreAgentService {
  private static proposals: Map<string, RemediationProposalRecord> = new Map();

  /**
   * Enforces AI operational authority boundaries. Rejects any attempt by AI SRE agents to perform restricted actions.
   */
  static evaluateSreAction(agentRole: SreAgentRole, attemptedAction: string): { permitted: boolean; reason?: string } {
    const descriptor = SRE_AGENTS_CATALOG[agentRole];
    if (!descriptor) return { permitted: false, reason: 'Unknown SRE agent role' };

    if (descriptor.restrictedActions.includes(attemptedAction)) {
      return {
        permitted: false,
        reason: `Operational Authority Boundary Violation: ${agentRole} is strictly prohibited from executing '${attemptedAction}'. Autonomous execution blocked.`,
      };
    }

    if (!descriptor.allowedActions.includes(attemptedAction)) {
      return {
        permitted: false,
        reason: `Action '${attemptedAction}' is outside the authorized scope of ${agentRole}.`,
      };
    }

    return { permitted: true };
  }

  static createRemediationProposal(params: {
    agentRole: SreAgentRole;
    incidentId?: string;
    title: string;
    diagnosis: string;
    recommendedAction: string;
    riskLevel?: 'LOW' | 'MEDIUM' | 'HIGH';
  }): RemediationProposalRecord {
    const id = `prop_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
    const proposal: RemediationProposalRecord = {
      id,
      agentRole: params.agentRole,
      incidentId: params.incidentId,
      title: params.title,
      diagnosis: params.diagnosis,
      recommendedAction: params.recommendedAction,
      riskLevel: params.riskLevel || 'LOW',
      status: 'PENDING_REVIEW',
      proposedAt: new Date().toISOString(),
    };

    this.proposals.set(id, proposal);
    return proposal;
  }

  static reviewProposal(proposalId: string, decision: 'APPROVED' | 'REJECTED'): RemediationProposalRecord {
    const prop = this.proposals.get(proposalId);
    if (!prop) throw new Error('Proposal not found');

    prop.status = decision;
    return prop;
  }

  static listProposals(): RemediationProposalRecord[] {
    return Array.from(this.proposals.values());
  }

  static reset(): void {
    this.proposals.clear();
  }
}
