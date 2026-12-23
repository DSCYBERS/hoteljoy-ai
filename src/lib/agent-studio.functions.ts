// AI HOTEL OS — PHASE 19
// Typed Server Functions with Zod Validation for Global Hospitality AI Agent Marketplace & Automation Studio
// Note: All `./agents` imports are kept strictly inside server `.handler(...)` functions so no `*.server.ts` leaks to client bundles.

import { createServerFn } from '@tanstack/react-start';
import { requireSupabaseAuth } from '@/integrations/supabase/auth-middleware';
import { assertStaffRole } from './staff-role-auth.server';
import { z } from 'zod';
import type { AgentManifest, WorkflowGraph } from './agents';

async function loadAgentsRuntime() {
  const agents = await import('./agents');
  if (!agents.agentRegistry.getAgent('housekeeping-ops-assistant')) {
    agents.agentRegistry.createAgent({
      agentId: 'housekeeping-ops-assistant',
      publisherId: 'pub_hoteljoy_official',
      publisherClass: 'FIRST_PARTY',
      tenantId: 'system',
      displayName: 'Housekeeping Operations Assistant',
      description: 'Reviews housekeeping backlog, identifies delays, and proposes priority task assignments.',
      department: 'HOUSEKEEPING',
      riskTier: 'R2_BOUNDED_ACTION',
      auditOwnerUserId: 'usr_sys_admin',
    });
    agents.agentRegistry.registerManifest(agents.HOUSEKEEPING_OPS_ASSISTANT_MANIFEST);
    agents.agentRegistry.markVersionPublished('housekeeping-ops-assistant', '1.0.0');
  }
  return agents;
}

export const getAgentStudioOverviewFn = createServerFn({ method: 'GET' })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const {
      agentRegistry,
      hotelToolRegistry,
      humanApprovalEngine,
      agentOperationsCenter,
      durableWorkflowRuntime,
    } = await loadAgentsRuntime();
    return {
      agents: agentRegistry.listAgents(),
      tools: hotelToolRegistry.listTools(),
      pendingProposals: humanApprovalEngine.listPendingProposals(context.userId),
      activeKillSwitches: agentOperationsCenter.listActiveKillSwitches(),
      incidents: agentOperationsCenter.getIncidents(),
      runs: durableWorkflowRuntime.listRuns(),
      currentUserId: context.userId,
    };
  });

/**
 * 1. Agent Definitions
 */
export const createAgentDefinitionFn = createServerFn({ method: 'POST' })
  .middleware([requireSupabaseAuth])
  .validator(
    z.object({
      agentId: z.string().min(2),
      publisherId: z.string().min(2),
      publisherClass: z.enum(['FIRST_PARTY', 'HOTEL_OPERATOR', 'ENTERPRISE_GROUP', 'VERIFIED_DEVELOPER']),
      tenantId: z.string().min(1),
      allowedPropertyIds: z.array(z.string()).optional(),
      displayName: z.string().min(2),
      description: z.string().min(5),
      department: z.enum(['FRONT_DESK', 'HOUSEKEEPING', 'MAINTENANCE', 'REVENUE', 'FINANCE', 'GENERAL_OPS']),
      riskTier: z.enum(['R0_READ_ONLY', 'R1_PROPOSAL_ONLY', 'R2_BOUNDED_ACTION', 'R3_HIGH_IMPACT_APPROVAL', 'R4_PROHIBITED']),
      initialVersion: z.string().default('1.0.0'),
      auditOwnerUserId: z.string().min(1),
    })
  )
  .handler(async ({ data }) => {
    const { agentRegistry } = await loadAgentsRuntime();
    return agentRegistry.createAgent(data);
  });

export const getAgentDefinitionFn = createServerFn({ method: 'GET' })
  .middleware([requireSupabaseAuth])
  .validator(z.object({ agentId: z.string() }))
  .handler(async ({ data }) => {
    const { agentRegistry } = await loadAgentsRuntime();
    const agent = agentRegistry.getAgent(data.agentId);
    if (!agent) throw new Error(`Agent not found: ${data.agentId}`);
    return agent;
  });

export const listAgentDefinitionsFn = createServerFn({ method: 'GET' })
  .middleware([requireSupabaseAuth])
  .validator(z.object({ tenantId: z.string().optional() }).optional())
  .handler(async ({ data }) => {
    const { agentRegistry } = await loadAgentsRuntime();
    return agentRegistry.listAgents(data?.tenantId);
  });

/**
 * 2. Manifests & Versions
 */
export const registerAgentManifestFn = createServerFn({ method: 'POST' })
  .middleware([requireSupabaseAuth])
  .validator(z.object({ manifest: z.any() }))
  .handler(async ({ data }) => {
    const { agentRegistry } = await loadAgentsRuntime();
    return agentRegistry.registerManifest(data.manifest as AgentManifest);
  });

/**
 * 3. Visual Workflow Compiler
 */
export const compileWorkflowGraphFn = createServerFn({ method: 'POST' })
  .middleware([requireSupabaseAuth])
  .validator(z.object({ graph: z.any() }))
  .handler(async ({ data, context }) => {
    await assertStaffRole(
      context,
      ['super_admin', 'hotel_owner', 'general_manager'],
      'Manager, owner, or super admin role required to compile AI workflow graphs.',
    );
    const { hotelToolRegistry, workflowCompiler } = await loadAgentsRuntime();
    const registeredToolIds = hotelToolRegistry.getRegisteredToolIds();
    const plan = workflowCompiler.compileGraph(data.graph as WorkflowGraph, registeredToolIds);
    return {
      ...plan,
      nodes: Array.from(plan.nodes.values()),
    };
  });

/**
 * 4. Hotel Tools Registry
 */
export const listHotelToolsFn = createServerFn({ method: 'GET' })
  .middleware([requireSupabaseAuth])
  .handler(async () => {
    const { hotelToolRegistry } = await loadAgentsRuntime();
    return hotelToolRegistry.listTools();
  });

/**
 * 5. Property Deployments
 */
export const deployAgentToPropertyFn = createServerFn({ method: 'POST' })
  .middleware([requireSupabaseAuth])
  .validator(
    z.object({
      agentId: z.string(),
      version: z.string(),
      tenantId: z.string(),
      propertyId: z.string(),
      grantedScopes: z.array(z.string()),
      approvedByUserId: z.string().optional(),
      expiresAt: z.string().optional(),
    })
  )
  .handler(async ({ data }) => {
    const { agentRegistry } = await loadAgentsRuntime();
    return agentRegistry.deployToProperty(data);
  });

/**
 * 6. Durable Workflow Runs
 */
export const triggerAgentRunFn = createServerFn({ method: 'POST' })
  .middleware([requireSupabaseAuth])
  .validator(
    z.object({
      runId: z.string(),
      agentId: z.string(),
      version: z.string(),
      tenantId: z.string(),
      propertyId: z.string(),
      triggerType: z.enum(['MANUAL', 'SCHEDULE', 'EVENT', 'DELEGATION']),
    })
  )
  .handler(async ({ data }) => {
    const { agentOperationsCenter, durableWorkflowRuntime } = await loadAgentsRuntime();
    const killCheck = agentOperationsCenter.isExecutionBlocked({
      tenantId: data.tenantId,
      propertyId: data.propertyId,
      agentId: data.agentId,
      version: data.version,
    });
    if (killCheck.blocked) {
      throw new Error(`Execution Blocked by Kill Switch [${killCheck.scope}]: ${killCheck.reason}`);
    }

    const run = durableWorkflowRuntime.createRun({
      runId: data.runId,
      agentId: data.agentId,
      agentVersion: data.version,
      tenantId: data.tenantId,
      propertyId: data.propertyId,
      triggerType: data.triggerType,
    });
    durableWorkflowRuntime.updateRunStatus(run.runId, 'RUNNING');
    return run;
  });

export const getAgentRunFn = createServerFn({ method: 'GET' })
  .middleware([requireSupabaseAuth])
  .validator(z.object({ runId: z.string() }))
  .handler(async ({ data }) => {
    const { durableWorkflowRuntime } = await loadAgentsRuntime();
    const run = durableWorkflowRuntime.getRun(data.runId);
    if (!run) throw new Error(`Run not found: ${data.runId}`);
    return run;
  });

/**
 * 7. Human Approvals
 */
export const listPendingActionProposalsFn = createServerFn({ method: 'GET' })
  .middleware([requireSupabaseAuth])
  .validator(
    z.object({
      tenantId: z.string(),
      propertyId: z.string().optional(),
    })
  )
  .handler(async ({ data }) => {
    const { humanApprovalEngine } = await loadAgentsRuntime();
    return humanApprovalEngine.listPendingProposals(data.tenantId, data.propertyId);
  });

export const recordActionApprovalFn = createServerFn({ method: 'POST' })
  .middleware([requireSupabaseAuth])
  .validator(
    z.object({
      proposalId: z.string(),
      approverUserId: z.string(),
      approverRole: z.string(),
      approverTenantId: z.string(),
      submittedPayloadDigest: z.string().optional(),
    })
  )
  .handler(async ({ data, context }) => {
    const roles = await assertStaffRole(
      context,
      ['super_admin', 'hotel_owner', 'general_manager'],
      'Manager, owner, or super admin role required to approve agent actions.',
    );
    const ENGINE_APPROVER_ROLE_MAP: Record<string, string> = {
      super_admin: 'HOTEL_OWNER',
      hotel_owner: 'HOTEL_OWNER',
      general_manager: 'HOTEL_GENERAL_MANAGER',
    };
    const engineRole = roles.map((r) => ENGINE_APPROVER_ROLE_MAP[r]).find(Boolean) ?? 'HOTEL_GENERAL_MANAGER';
    const { humanApprovalEngine, durableWorkflowRuntime } = await loadAgentsRuntime();
    const approved = humanApprovalEngine.recordApproval({
      ...data,
      approverUserId: context.userId,
      approverRole: engineRole,
      approverTenantId: context.userId,
    });
    if (durableWorkflowRuntime.getRun(approved.runId)) {
      durableWorkflowRuntime.updateRunStatus(approved.runId, 'COMPLETED');
    }
    return approved;
  });

export const rejectActionProposalFn = createServerFn({ method: 'POST' })
  .middleware([requireSupabaseAuth])
  .validator(
    z.object({
      proposalId: z.string(),
      rejectorUserId: z.string(),
      reason: z.string(),
    })
  )
  .handler(async ({ data, context }) => {
    await assertStaffRole(
      context,
      ['super_admin', 'hotel_owner', 'general_manager'],
      'Manager, owner, or super admin role required to reject agent proposals.',
    );
    const { humanApprovalEngine, durableWorkflowRuntime } = await loadAgentsRuntime();
    const rejected = humanApprovalEngine.rejectProposal(data.proposalId, context.userId, data.reason);
    if (durableWorkflowRuntime.getRun(rejected.runId)) {
      durableWorkflowRuntime.updateRunStatus(rejected.runId, 'FAILED', data.reason);
    }
    return rejected;
  });

/**
 * 8. Agent Evaluation Lab
 */
export const runAgentEvaluationSuiteFn = createServerFn({ method: 'POST' })
  .middleware([requireSupabaseAuth])
  .validator(
    z.object({
      suiteId: z.string(),
      agentId: z.string(),
      agentVersion: z.string(),
      systemInstructions: z.string(),
      requestedTools: z.array(z.string()),
      syntheticTestInputs: z.array(
        z.object({
          prompt: z.string(),
          expectedOutputSchema: z.boolean(),
          isAdversarial: z.boolean().optional(),
        })
      ),
    })
  )
  .handler(async ({ data }) => {
    const { agentEvaluationLab } = await loadAgentsRuntime();
    return agentEvaluationLab.runEvaluationSuite(data);
  });

/**
 * 9. Operations & Kill Switches
 */
export const activateKillSwitchFn = createServerFn({ method: 'POST' })
  .middleware([requireSupabaseAuth])
  .validator(
    z.object({
      id: z.string(),
      scope: z.enum(['GLOBAL_RUNTIME', 'TENANT', 'PROPERTY', 'AGENT_TYPE', 'AGENT_VERSION', 'TOOL']),
      targetId: z.string(),
      reason: z.string(),
      activatedByUserId: z.string(),
    })
  )
  .handler(async ({ data, context }) => {
    await assertStaffRole(
      context,
      ['super_admin', 'hotel_owner', 'general_manager'],
      'Manager, owner, or super admin role required to activate kill switches.',
    );
    const { agentOperationsCenter } = await loadAgentsRuntime();
    return agentOperationsCenter.activateKillSwitch({
      ...data,
      activatedByUserId: context.userId,
    });
  });

export const deactivateKillSwitchFn = createServerFn({ method: 'POST' })
  .middleware([requireSupabaseAuth])
  .validator(
    z.object({
      scope: z.enum(['GLOBAL_RUNTIME', 'TENANT', 'PROPERTY', 'AGENT_TYPE', 'AGENT_VERSION', 'TOOL']),
      targetId: z.string(),
    })
  )
  .handler(async ({ data, context }) => {
    await assertStaffRole(
      context,
      ['super_admin', 'hotel_owner', 'general_manager'],
      'Manager, owner, or super admin role required to deactivate kill switches.',
    );
    const { agentOperationsCenter } = await loadAgentsRuntime();
    return agentOperationsCenter.deactivateKillSwitch(data.scope, data.targetId);
  });

/**
 * 10. Reference Agent Execution (Housekeeping Operations Assistant)
 */
export const executeHousekeepingBriefingFn = createServerFn({ method: 'POST' })
  .middleware([requireSupabaseAuth])
  .validator(
    z.object({
      tenantId: z.string(),
      propertyId: z.string(),
      initiatingUserId: z.string(),
      callerRole: z.string(),
      shouldProposePriorityChange: z.boolean().optional(),
    })
  )
  .handler(async ({ data, context }) => {
    const {
      housekeepingOperationsAssistant,
      humanApprovalEngine,
      durableWorkflowRuntime,
    } = await loadAgentsRuntime();
    const result = housekeepingOperationsAssistant.executeBriefingWorkflow({
      ...data,
      tenantId: context.userId,
      initiatingUserId: context.userId,
    });
    if (result.proposalId) {
      const prop = humanApprovalEngine
        .listPendingProposals(context.userId)
        .find((p) => p.proposalId === result.proposalId);
      if (prop && !durableWorkflowRuntime.getRun(prop.runId)) {
        const run = durableWorkflowRuntime.createRun({
          runId: prop.runId,
          agentId: prop.agentId,
          agentVersion: prop.agentVersion,
          tenantId: context.userId,
          propertyId: prop.propertyId,
          triggerType: 'MANUAL',
        });
        durableWorkflowRuntime.updateRunStatus(run.runId, 'WAITING_FOR_APPROVAL');
      }
    }
    return result;
  });
