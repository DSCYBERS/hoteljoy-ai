/**
 * Phase 19: Global Hospitality AI Agent Marketplace & Enterprise Automation Studio Barrel
 */

import { agentRegistry } from './agent-registry.server';
import { workflowCompiler } from './workflow-compiler.server';
import { hotelToolRegistry } from './hotel-tool-registry.server';
import { toolAuthorizationGateway } from './tool-authorization-gateway.server';
import { humanApprovalEngine } from './human-approval-engine.server';
import { durableWorkflowRuntime } from './durable-workflow-runtime.server';
import { multiAgentOrchestrator } from './multi-agent-orchestrator.server';
import { knowledgeRetrievalEngine } from './knowledge-retrieval-engine.server';
import { modelGatewayRouter } from './model-gateway-router.server';
import { agentEvaluationLab } from './agent-evaluation-lab.server';
import { agentOperationsCenter } from './agent-operations-center.server';
import { housekeepingOperationsAssistant } from './housekeeping-operations-assistant.server';

export * from './agent-registry.server';
export * from './workflow-compiler.server';
export * from './hotel-tool-registry.server';
export type { RiskTier } from './agent-registry.server';
export * from './tool-authorization-gateway.server';
export * from './human-approval-engine.server';
export * from './durable-workflow-runtime.server';
export * from './multi-agent-orchestrator.server';
export * from './knowledge-retrieval-engine.server';
export * from './model-gateway-router.server';
export * from './agent-evaluation-lab.server';
export * from './agent-operations-center.server';
export * from './housekeeping-operations-assistant.server';

/**
 * Resets state across all Phase 19 in-memory agent studio services.
 * Essential for pristine test runs and clean teardowns.
 */
export function resetAllAgentStudioServices(): void {
  agentRegistry.clear();
  workflowCompiler.clear();
  hotelToolRegistry.clear();
  toolAuthorizationGateway.clear();
  humanApprovalEngine.clear();
  durableWorkflowRuntime.clear();
  multiAgentOrchestrator.clear();
  knowledgeRetrievalEngine.clear();
  modelGatewayRouter.clear();
  agentEvaluationLab.clear();
  agentOperationsCenter.clear();
  housekeepingOperationsAssistant.clear();
}
