/**
 * Phase 16 V2: Hotel Launch Dependency Graph Engine
 * Enforces strict topological prerequisites for hotel onboarding across PMS, OTA, payments, and launch approval.
 */

export interface DependencyNode {
  code: string;
  name: string;
  dependsOn: string[];
  isSatisfied: boolean;
  satisfiedBy?: string;
  evidenceNotes?: string;
  satisfiedAt?: string;
}

export interface PropertyDependencyGraph {
  propertyId: string;
  nodes: Map<string, DependencyNode>;
}

const DEFAULT_GRAPH_NODES: Array<{ code: string; name: string; dependsOn: string[] }> = [
  { code: 'PROPERTY_IDENTITY', name: 'Verified Property Identity & Legal Entity', dependsOn: [] },
  { code: 'ROOM_TYPE_CONFIGURATION', name: 'Room Inventory & Physical Classes', dependsOn: ['PROPERTY_IDENTITY'] },
  { code: 'RATE_PLAN_MAPPING', name: 'Dynamic Rate Plans & Policies', dependsOn: ['ROOM_TYPE_CONFIGURATION'] },
  { code: 'OTA_PROVIDER_MAPPING', name: 'OTA Channel Room & Rate Mapping', dependsOn: ['RATE_PLAN_MAPPING'] },
  { code: 'OTA_ARI_CONTRACT_TEST', name: 'OTA ARI 2-Way Contract Test', dependsOn: ['OTA_PROVIDER_MAPPING'] },
  { code: 'OTA_PROVIDER_APPROVAL', name: 'Partner Official Authorization Cert', dependsOn: ['OTA_ARI_CONTRACT_TEST'] },
  { code: 'OTA_LIVE_ENABLEMENT', name: 'Live OTA Distribution Activation', dependsOn: ['OTA_PROVIDER_APPROVAL'] },
  { code: 'PAYMENT_PROVIDER_SETUP', name: 'Merchant Payment Processor Credentials', dependsOn: ['PROPERTY_IDENTITY'] },
  { code: 'WEBHOOK_VERIFICATION', name: 'Payment Webhook Signature Validation', dependsOn: ['PAYMENT_PROVIDER_SETUP'] },
  { code: 'PAYMENT_RECONCILIATION_TEST', name: 'Settlement Batch Clearing Dry-Run', dependsOn: ['WEBHOOK_VERIFICATION'] },
  { code: 'LIVE_PAYMENT_ENABLEMENT', name: 'Production Merchant Gateway Activation', dependsOn: ['PAYMENT_RECONCILIATION_TEST'] },
  { code: 'STAFF_RBAC', name: 'Staff User Enrollment & MFA Enforcement', dependsOn: ['PROPERTY_IDENTITY'] },
  { code: 'STAFF_TRAINING', name: 'Staff Certification Assessment (>90%)', dependsOn: ['STAFF_RBAC'] },
  { code: 'PHASE15_GATE_CLEARANCE', name: 'Phase 15 Production Assurance Authority Sign-off', dependsOn: ['ROOM_TYPE_CONFIGURATION', 'RATE_PLAN_MAPPING', 'STAFF_TRAINING'] },
  { code: 'CUTOVER_APPROVAL', name: 'Executive Operations Cutover Authorization', dependsOn: ['PHASE15_GATE_CLEARANCE', 'LIVE_PAYMENT_ENABLEMENT'] },
];

class OnboardingDependencyGraphEngine {
  private graphs = new Map<string, PropertyDependencyGraph>(); // propertyId -> graph

  public initGraph(propertyId: string): PropertyDependencyGraph {
    const nodes = new Map<string, DependencyNode>();
    for (const def of DEFAULT_GRAPH_NODES) {
      nodes.set(def.code, {
        code: def.code,
        name: def.name,
        dependsOn: [...def.dependsOn],
        isSatisfied: false,
      });
    }

    const graph: PropertyDependencyGraph = { propertyId, nodes };
    this.graphs.set(propertyId, graph);
    return graph;
  }

  public getGraph(propertyId: string): PropertyDependencyGraph {
    let graph = this.graphs.get(propertyId);
    if (!graph) {
      graph = this.initGraph(propertyId);
    }
    return graph;
  }

  public satisfyNode(params: {
    propertyId: string;
    nodeCode: string;
    actorId: string;
    evidenceNotes: string;
  }): DependencyNode {
    const graph = this.getGraph(params.propertyId);
    const node = graph.nodes.get(params.nodeCode);
    if (!node) {
      throw new Error(`Node ${params.nodeCode} not found in dependency graph`);
    }

    if (node.isSatisfied) {
      throw new Error(`Duplicate Checkpoint Error: Checkpoint ${params.nodeCode} is already completed`);
    }

    // Verify all prerequisites
    for (const depCode of node.dependsOn) {
      const depNode = graph.nodes.get(depCode);
      if (!depNode || !depNode.isSatisfied) {
        throw new Error(
          `Dependency Violation: Cannot satisfy ${params.nodeCode} because prerequisite '${depCode}' is not satisfied!`
        );
      }
    }

    node.isSatisfied = true;
    node.satisfiedBy = params.actorId;
    node.evidenceNotes = params.evidenceNotes;
    node.satisfiedAt = new Date().toISOString();
    return node;
  }

  public invalidateNode(propertyId: string, nodeCode: string): void {
    const graph = this.getGraph(propertyId);
    const node = graph.nodes.get(nodeCode);
    if (!node) return;

    node.isSatisfied = false;
    node.satisfiedAt = undefined;

    // Recursively invalidate all downstream nodes that depend on this node
    for (const [, otherNode] of graph.nodes) {
      if (otherNode.dependsOn.includes(nodeCode) && otherNode.isSatisfied) {
        this.invalidateNode(propertyId, otherNode.code);
      }
    }
  }

  public isNodeSatisfied(propertyId: string, nodeCode: string): boolean {
    const graph = this.graphs.get(propertyId);
    if (!graph) return false;
    const node = graph.nodes.get(nodeCode);
    return !!node?.isSatisfied;
  }

  public reset(): void {
    this.graphs.clear();
  }
}

export const onboardingDependencyGraphEngine = new OnboardingDependencyGraphEngine();
