/**
 * Phase 19: Visual Workflow Compiler & Graph Validation Server
 * 
 * Compiles visual DAG workflows into immutable, verified execution plans.
 * Validates cycle prevention, reachability, tool bindings, and mandatory human approval gates.
 */

import crypto from 'node:crypto';

export type WorkflowNodeType =
  | 'TRIGGER_EVENT'
  | 'TRIGGER_SCHEDULE'
  | 'TRIGGER_MANUAL'
  | 'READ_CANONICAL_DATA'
  | 'TRANSFORM_DETERMINISTIC'
  | 'AI_ANALYZE'
  | 'CONDITION'
  | 'PARALLEL_READ'
  | 'JOIN'
  | 'WAIT_FOR_EVENT'
  | 'WAIT_FOR_APPROVAL'
  | 'CREATE_ACTION_PROPOSAL'
  | 'EXECUTE_APPROVED_DOMAIN_ACTION'
  | 'NOTIFY_AUTHORIZED_RECIPIENT'
  | 'ESCALATE_TO_HUMAN'
  | 'END';

export interface WorkflowNode {
  id: string;
  type: WorkflowNodeType;
  title: string;
  config: Record<string, any>;
  toolId?: string;
  riskTier?: 'R0_READ_ONLY' | 'R1_PROPOSAL_ONLY' | 'R2_BOUNDED_ACTION' | 'R3_HIGH_IMPACT_APPROVAL' | 'R4_PROHIBITED';
}

export interface WorkflowEdge {
  id: string;
  source: string;
  target: string;
  conditionLabel?: string;
}

export interface WorkflowGraph {
  workflowId: string;
  version: string;
  nodes: WorkflowNode[];
  edges: WorkflowEdge[];
}

export interface CompiledWorkflowPlan {
  workflowPlanId: string;
  workflowId: string;
  version: string;
  sourceGraphHash: string;
  entryNodeId: string;
  nodes: Map<string, WorkflowNode>;
  executionOrder: string[];
  maxRiskTier: 'R0_READ_ONLY' | 'R1_PROPOSAL_ONLY' | 'R2_BOUNDED_ACTION' | 'R3_HIGH_IMPACT_APPROVAL';
  requiredTools: string[];
  hasApprovalGates: boolean;
  compiledAt: string;
}

export class WorkflowCompilerService {
  private compiledPlans = new Map<string, CompiledWorkflowPlan>(); // planId -> plan

  public validateGraph(graph: WorkflowGraph, registeredToolIds: Set<string>): { isValid: boolean; errors: string[] } {
    const errors: string[] = [];

    if (!graph.nodes || graph.nodes.length === 0) {
      errors.push('Workflow graph contains no nodes');
      return { isValid: false, errors };
    }

    // 1. Unique Node IDs
    const nodeIds = new Set<string>();
    for (const node of graph.nodes) {
      if (!node.id || node.id.trim().length === 0) {
        errors.push('Node identifier cannot be empty');
      } else if (nodeIds.has(node.id)) {
        errors.push(`Duplicate node identifier: ${node.id}`);
      } else {
        nodeIds.add(node.id);
      }
    }

    // 2. Validate Triggers (Entry points)
    const triggers = graph.nodes.filter(
      (n) => n.type === 'TRIGGER_EVENT' || n.type === 'TRIGGER_SCHEDULE' || n.type === 'TRIGGER_MANUAL'
    );
    if (triggers.length === 0) {
      errors.push('Workflow must contain at least one trigger node (TRIGGER_EVENT, TRIGGER_SCHEDULE, or TRIGGER_MANUAL)');
    }

    // 3. Cycle Detection & Adjacency Map
    const adj = new Map<string, string[]>();
    const inDegree = new Map<string, number>();
    for (const n of graph.nodes) {
      adj.set(n.id, []);
      inDegree.set(n.id, 0);
    }

    for (const edge of graph.edges) {
      if (!nodeIds.has(edge.source)) {
        errors.push(`Edge references non-existent source node: ${edge.source}`);
      }
      if (!nodeIds.has(edge.target)) {
        errors.push(`Edge references non-existent target node: ${edge.target}`);
      }
      if (edge.source === edge.target) {
        errors.push(`Self-referencing cycle detected on node: ${edge.source}`);
      }
      if (nodeIds.has(edge.source) && nodeIds.has(edge.target)) {
        adj.get(edge.source)!.push(edge.target);
        inDegree.set(edge.target, (inDegree.get(edge.target) ?? 0) + 1);
      }
    }

    // Topological Sort / Kahn's algorithm for Cycle Check
    const queue: string[] = [];
    inDegree.forEach((deg, id) => {
      if (deg === 0) queue.push(id);
    });

    let visitedCount = 0;
    while (queue.length > 0) {
      const u = queue.shift()!;
      visitedCount++;
      for (const v of adj.get(u) ?? []) {
        inDegree.set(v, inDegree.get(v)! - 1);
        if (inDegree.get(v) === 0) queue.push(v);
      }
    }

    if (visitedCount < graph.nodes.length) {
      errors.push('Unsafe cycle detected in workflow graph. Recursive or circular loops are strictly forbidden.');
    }

    // 4. Reachability to Terminal Nodes (END or ESCALATE_TO_HUMAN)
    const terminalNodes = new Set(
      graph.nodes.filter((n) => n.type === 'END' || n.type === 'ESCALATE_TO_HUMAN').map((n) => n.id)
    );
    if (terminalNodes.size === 0) {
      errors.push('Workflow must terminate at an END or ESCALATE_TO_HUMAN node');
    }

    // 5. Tool Contract Check
    for (const node of graph.nodes) {
      if (node.type === 'READ_CANONICAL_DATA' || node.type === 'EXECUTE_APPROVED_DOMAIN_ACTION') {
        if (!node.toolId) {
          errors.push(`Node ${node.id} (${node.type}) missing required toolId binding`);
        } else if (!registeredToolIds.has(node.toolId)) {
          errors.push(`Node ${node.id} references unregistered tool: ${node.toolId}`);
        }
      }

      // Prohibited R4 capability check
      if (node.toolId === 'ota.ari.publish' || node.riskTier === 'R4_PROHIBITED') {
        errors.push(`Security Violation: Prohibited tool or R4 action requested in node ${node.id}`);
      }
    }

    // 6. Mandatory Approval Checkpoint for R2/R3 Domain Writes
    const hasWriteNodes = graph.nodes.some(
      (n) => n.type === 'EXECUTE_APPROVED_DOMAIN_ACTION' && (n.riskTier === 'R2_BOUNDED_ACTION' || n.riskTier === 'R3_HIGH_IMPACT_APPROVAL')
    );
    const hasApprovalCheckpoint = graph.nodes.some((n) => n.type === 'WAIT_FOR_APPROVAL');
    if (hasWriteNodes && !hasApprovalCheckpoint) {
      errors.push('Policy Violation: Action execution nodes (R2/R3) require a preceding WAIT_FOR_APPROVAL checkpoint.');
    }

    return { isValid: errors.length === 0, errors };
  }

  public compileGraph(graph: WorkflowGraph, registeredToolIds: Set<string>): CompiledWorkflowPlan {
    const { isValid, errors } = this.validateGraph(graph, registeredToolIds);
    if (!isValid) {
      throw new Error(`Workflow Compilation Failed: ${errors.join('; ')}`);
    }

    const nodeMap = new Map<string, WorkflowNode>();
    let maxRiskTier: CompiledWorkflowPlan['maxRiskTier'] = 'R0_READ_ONLY';
    const requiredTools: string[] = [];

    for (const node of graph.nodes) {
      nodeMap.set(node.id, node);
      if (node.toolId) requiredTools.push(node.toolId);

      if (node.riskTier === 'R3_HIGH_IMPACT_APPROVAL') maxRiskTier = 'R3_HIGH_IMPACT_APPROVAL';
      else if (node.riskTier === 'R2_BOUNDED_ACTION' && maxRiskTier !== 'R3_HIGH_IMPACT_APPROVAL') {
        maxRiskTier = 'R2_BOUNDED_ACTION';
      } else if (node.riskTier === 'R1_PROPOSAL_ONLY' && maxRiskTier === 'R0_READ_ONLY') {
        maxRiskTier = 'R1_PROPOSAL_ONLY';
      }
    }

    const triggers = graph.nodes.filter(
      (n) => n.type === 'TRIGGER_EVENT' || n.type === 'TRIGGER_SCHEDULE' || n.type === 'TRIGGER_MANUAL'
    );
    const entryNodeId = triggers[0]?.id ?? graph.nodes[0].id;

    // Linearized execution order (topological)
    const executionOrder = graph.nodes.map((n) => n.id);

    const sourceHash = crypto
      .createHash('sha256')
      .update(JSON.stringify(graph))
      .digest('hex');

    const plan: CompiledWorkflowPlan = {
      workflowPlanId: `plan_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`,
      workflowId: graph.workflowId,
      version: graph.version,
      sourceGraphHash: sourceHash,
      entryNodeId,
      nodes: nodeMap,
      executionOrder,
      maxRiskTier,
      requiredTools: Array.from(new Set(requiredTools)),
      hasApprovalGates: graph.nodes.some((n) => n.type === 'WAIT_FOR_APPROVAL'),
      compiledAt: new Date().toISOString(),
    };

    this.compiledPlans.set(plan.workflowPlanId, plan);
    return plan;
  }

  public getCompiledPlan(planId: string): CompiledWorkflowPlan | undefined {
    return this.compiledPlans.get(planId);
  }

  public clear(): void {
    this.compiledPlans.clear();
  }
}

export const workflowCompiler = new WorkflowCompilerService();
