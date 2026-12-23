/**
 * Phase 16: Global Hotel Fleet Operations, AI Customer Success & Autonomous Support Cloud
 * Domain Services Unified Index & Isolation Reset Utilities
 */

export * from './tenant-provisioning-orchestrator.server';
export * from './property-onboarding-factory.server';
export * from './fleet-health-monitor.server';
export * from './integration-operations-center.server';
export * from './support-case-engine.server';
export * from './ai-support-copilot.server';
export * from './self-healing-orchestrator.server';
export * from './sla-escalation-clock.server';
export * from './customer-success-intelligence.server';
export * from './commercial-subscription-ops.server';
export * from './feature-flag-controller.server';
export * from './just-in-time-support-access.server';
export * from './customer-offboarding-manager.server';
export * from './finops-capacity-planner.server';

import { tenantProvisioningOrchestrator } from './tenant-provisioning-orchestrator.server';
import { propertyOnboardingFactory } from './property-onboarding-factory.server';
import { fleetHealthMonitor } from './fleet-health-monitor.server';
import { integrationOperationsCenter } from './integration-operations-center.server';
import { supportCaseEngine } from './support-case-engine.server';
import { aiSupportCopilot } from './ai-support-copilot.server';
import { selfHealingOrchestrator } from './self-healing-orchestrator.server';
import { slaEscalationClock } from './sla-escalation-clock.server';
import { customerSuccessIntelligence } from './customer-success-intelligence.server';
import { commercialSubscriptionOps } from './commercial-subscription-ops.server';
import { featureFlagController } from './feature-flag-controller.server';
import { justInTimeSupportAccess } from './just-in-time-support-access.server';
import { customerOffboardingManager } from './customer-offboarding-manager.server';
import { finOpsCapacityPlanner } from './finops-capacity-planner.server';

/**
 * Resets all in-memory state across all Phase 16 Fleet Operations domain services.
 * Guarantees zero cross-scenario test pollution.
 */
export function resetAllFleetServices(): void {
  tenantProvisioningOrchestrator.reset();
  propertyOnboardingFactory.reset();
  fleetHealthMonitor.reset();
  integrationOperationsCenter.reset();
  supportCaseEngine.reset();
  aiSupportCopilot.reset();
  selfHealingOrchestrator.reset();
  slaEscalationClock.reset();
  customerSuccessIntelligence.reset();
  commercialSubscriptionOps.reset();
  featureFlagController.reset();
  justInTimeSupportAccess.reset();
  customerOffboardingManager.reset();
  finOpsCapacityPlanner.reset();
}
