/**
 * Phase 15 V2: Mission-Critical Assurance Domain Services Index
 * Unified exports and test-isolation reset utilities.
 */

export * from './deterministic-hotel-lab.server';
export * from './state-machine-verifier.server';
export * from './cross-service-saga-engine.server';
export * from './ota-provider-evidence-hub.server';
export * from './ari-reconciliation-fencer.server';
export * from './adversarial-security-redteam.server';
export * from './ai-governance-redteam.server';
export * from './chaos-resilience-engine.server';
export * from './shadow-migration-factory.server';
export * from './property-launch-authority.server';
export * from './assurance-evidence-ledger.server';

import { deterministicHotelLab } from './deterministic-hotel-lab.server';
import { stateMachineVerifier } from './state-machine-verifier.server';
import { crossServiceSagaEngine } from './cross-service-saga-engine.server';
import { otaProviderEvidenceHub } from './ota-provider-evidence-hub.server';
import { ariReconciliationFencer } from './ari-reconciliation-fencer.server';
import { adversarialSecurityRedTeam } from './adversarial-security-redteam.server';
import { aiGovernanceRedTeam } from './ai-governance-redteam.server';
import { chaosResilienceEngine } from './chaos-resilience-engine.server';
import { shadowMigrationFactory } from './shadow-migration-factory.server';
import { propertyLaunchAuthority } from './property-launch-authority.server';
import { assuranceEvidenceLedger } from './assurance-evidence-ledger.server';

/**
 * Resets all in-memory state across all Phase 15 V2 domain services.
 */
export function resetAllAssuranceV2Services(): void {
  deterministicHotelLab.reset();
  stateMachineVerifier.reset();
  crossServiceSagaEngine.reset();
  otaProviderEvidenceHub.reset();
  ariReconciliationFencer.reset();
  adversarialSecurityRedTeam.reset();
  aiGovernanceRedTeam.reset();
  chaosResilienceEngine.reset();
  shadowMigrationFactory.reset();
  propertyLaunchAuthority.reset();
  assuranceEvidenceLedger.reset();
}
