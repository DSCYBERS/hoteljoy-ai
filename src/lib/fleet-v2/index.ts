/**
 * Phase 16 V2: Global Hospitality Fleet Reliability, Autonomous Operations & Enterprise Customer Trust Cloud
 * Domain Services Unified Index & Isolation Reset Utilities
 */

export * from './tenant-provisioning-saga.server';
export * from './onboarding-dependency-graph.server';
export * from './property-capability-readiness.server';
export * from './business-integrity-probes.server';
export * from './fleet-digital-twin.server';
export * from './ota-fleet-operations.server';
export * from './finance-integration-health.server';
export * from './sli-slo-engine-v2.server';
export * from './incident-command-automation.server';
export * from './zero-trust-support-sessions.server';
export * from './support-ai-multi-agent.server';
export * from './recovery-safety-kernel.server';
export * from './fleet-release-orchestrator.server';
export * from './customer-trust-portal.server';
export * from './multi-region-resilience.server';
export * from './operations-evidence-registry.server';

import { tenantProvisioningSagaEngine } from './tenant-provisioning-saga.server';
import { onboardingDependencyGraphEngine } from './onboarding-dependency-graph.server';
import { propertyCapabilityReadinessEngine } from './property-capability-readiness.server';
import { businessIntegrityProbesEngine } from './business-integrity-probes.server';
import { fleetDigitalTwinEngine } from './fleet-digital-twin.server';
import { otaFleetOperationsEngine } from './ota-fleet-operations.server';
import { financeIntegrationHealthEngine } from './finance-integration-health.server';
import { sliSloEngineV2 } from './sli-slo-engine-v2.server';
import { incidentCommandAutomationEngine } from './incident-command-automation.server';
import { zeroTrustSupportSessionsEngine } from './zero-trust-support-sessions.server';
import { supportAIMultiAgentNetwork } from './support-ai-multi-agent.server';
import { recoverySafetyKernel } from './recovery-safety-kernel.server';
import { fleetReleaseOrchestrator } from './fleet-release-orchestrator.server';
import { customerTrustPortalEngine } from './customer-trust-portal.server';
import { multiRegionResilienceEngine } from './multi-region-resilience.server';
import { operationsEvidenceRegistry } from './operations-evidence-registry.server';

/**
 * Resets all in-memory state across all Phase 16 V2 domain services.
 * Guarantees complete Vitest scenario isolation.
 */
export function resetAllFleetV2Services(): void {
  tenantProvisioningSagaEngine.reset();
  onboardingDependencyGraphEngine.reset();
  propertyCapabilityReadinessEngine.reset();
  businessIntegrityProbesEngine.reset();
  fleetDigitalTwinEngine.reset();
  otaFleetOperationsEngine.reset();
  financeIntegrationHealthEngine.reset();
  sliSloEngineV2.reset();
  incidentCommandAutomationEngine.reset();
  zeroTrustSupportSessionsEngine.reset();
  supportAIMultiAgentNetwork.reset();
  recoverySafetyKernel.reset();
  fleetReleaseOrchestrator.reset();
  customerTrustPortalEngine.reset();
  multiRegionResilienceEngine.reset();
  operationsEvidenceRegistry.reset();
}
