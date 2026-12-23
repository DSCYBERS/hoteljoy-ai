/**
 * Phase 15: Assurance Domain Services Export Index
 * Unified entry point and reset utility for all production assurance services.
 */

export * from './invariant-engine.server';
export * from './ota-certification-tracker.server';
export * from './booking-integrity-verifier.server';
export * from './financial-integrity-lab.server';
export * from './security-tenant-assurance.server';
export * from './ai-edge-safety-evaluator.server';
export * from './disaster-recovery-simulator.server';
export * from './hotel-migration-orchestrator.server';
export * from './ota-cutover-controller.server';
export * from './release-governance-engine.server';
export * from './hotel-launch-readiness-center.server';

import { invariantEngine } from './invariant-engine.server';
import { otaCertificationTracker } from './ota-certification-tracker.server';
import { bookingIntegrityVerifier } from './booking-integrity-verifier.server';
import { financialIntegrityLab } from './financial-integrity-lab.server';
import { securityTenantAssurance } from './security-tenant-assurance.server';
import { aiEdgeSafetyEvaluator } from './ai-edge-safety-evaluator.server';
import { disasterRecoverySimulator } from './disaster-recovery-simulator.server';
import { hotelMigrationOrchestrator } from './hotel-migration-orchestrator.server';
import { otaCutoverController } from './ota-cutover-controller.server';
import { releaseGovernanceEngine } from './release-governance-engine.server';
import { hotelLaunchReadinessCenter } from './hotel-launch-readiness-center.server';

/**
 * Resets all in-memory state across all Phase 15 assurance services.
 * Essential for Vitest test isolation and test suite repeatability.
 */
export function resetAllAssuranceServices(): void {
  invariantEngine.reset();
  otaCertificationTracker.reset();
  bookingIntegrityVerifier.reset();
  financialIntegrityLab.reset();
  securityTenantAssurance.reset();
  aiEdgeSafetyEvaluator.reset();
  disasterRecoverySimulator.reset();
  hotelMigrationOrchestrator.reset();
  otaCutoverController.reset();
  releaseGovernanceEngine.reset();
  hotelLaunchReadinessCenter.reset();
}
