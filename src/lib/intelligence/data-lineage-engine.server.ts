/**
 * Phase 14: Data Lineage Engine (OpenLineage Graph Model)
 * Tracks nodes (dataset, job, transformation, metric, dashboard, decision) and directed edges.
 */

export type LineageNodeType =
  | 'DATASET'
  | 'JOB'
  | 'TRANSFORMATION'
  | 'METRIC'
  | 'DASHBOARD'
  | 'DECISION';

export type LineageEdgeType =
  | 'PRODUCES'
  | 'CONSUMES'
  | 'DERIVED_FROM'
  | 'DISPLAYS'
  | 'INFORMS';

export interface LineageNode {
  id: string;
  type: LineageNodeType;
  name: string;
  metadata?: Record<string, any>;
}

export interface LineageEdge {
  sourceId: string;
  targetId: string;
  type: LineageEdgeType;
}

export class DataLineageEngineService {
  private nodes: Map<string, LineageNode> = new Map();
  private edges: LineageEdge[] = [];

  constructor() {
    this.seedDefaultHospitalityLineage();
  }

  public reset(): void {
    this.nodes.clear();
    this.edges = [];
    this.seedDefaultHospitalityLineage();
  }

  private seedDefaultHospitalityLineage(): void {
    // Standard hospitality nodes
    this.addNode('pms.reservations', 'DATASET', 'PMS Reservations Table');
    this.addNode('pos.orders', 'DATASET', 'POS Orders Table');
    this.addNode('gl.journal_entries', 'DATASET', 'General Ledger Journal Entries');
    this.addNode('job.night_audit_rollup', 'JOB', 'Night Audit Financial Rollup');
    this.addNode('tx.adr_revpar_calc', 'TRANSFORMATION', 'ADR & RevPAR Aggregator');
    this.addNode('metric.adr', 'METRIC', 'Average Daily Rate');
    this.addNode('metric.revpar', 'METRIC', 'Revenue Per Available Room');
    this.addNode('metric.goppar', 'METRIC', 'Gross Operating Profit Per Available Room');
    this.addNode('dash.executive_overview', 'DASHBOARD', 'Executive Suite Dashboard');

    // Edges
    this.addEdge('pms.reservations', 'job.night_audit_rollup', 'CONSUMES');
    this.addEdge('gl.journal_entries', 'job.night_audit_rollup', 'CONSUMES');
    this.addEdge('job.night_audit_rollup', 'tx.adr_revpar_calc', 'PRODUCES');
    this.addEdge('tx.adr_revpar_calc', 'metric.adr', 'DERIVED_FROM');
    this.addEdge('tx.adr_revpar_calc', 'metric.revpar', 'DERIVED_FROM');
    this.addEdge('tx.adr_revpar_calc', 'metric.goppar', 'DERIVED_FROM');
    this.addEdge('metric.adr', 'dash.executive_overview', 'DISPLAYS');
    this.addEdge('metric.revpar', 'dash.executive_overview', 'DISPLAYS');
    this.addEdge('metric.goppar', 'dash.executive_overview', 'DISPLAYS');
  }

  public addNode(
    id: string,
    type: LineageNodeType,
    name: string,
    metadata?: Record<string, unknown>
  ): LineageNode {
    const node: LineageNode = { id, type, name, metadata };
    this.nodes.set(id, node);
    return node;
  }

  public addEdge(sourceId: string, targetId: string, type: LineageEdgeType): LineageEdge {
    const edge: LineageEdge = { sourceId, targetId, type };
    this.edges.push(edge);
    return edge;
  }

  public getNode(id: string): LineageNode | undefined {
    return this.nodes.get(id);
  }

  public getUpstreamLineage(targetId: string): { nodes: LineageNode[]; edges: LineageEdge[] } {
    const visitedNodes = new Set<string>();
    const resultEdges: LineageEdge[] = [];

    const queue: string[] = [targetId];
    while (queue.length > 0) {
      const current = queue.shift()!;
      for (const edge of this.edges) {
        if (edge.targetId === current && !visitedNodes.has(edge.sourceId)) {
          visitedNodes.add(edge.sourceId);
          resultEdges.push(edge);
          queue.push(edge.sourceId);
        }
      }
    }

    const resultNodes: LineageNode[] = [];
    for (const id of visitedNodes) {
      const node = this.nodes.get(id);
      if (node) resultNodes.push(node);
    }

    return { nodes: resultNodes, edges: resultEdges };
  }

  public getDownstreamLineage(sourceId: string): { nodes: LineageNode[]; edges: LineageEdge[] } {
    const visitedNodes = new Set<string>();
    const resultEdges: LineageEdge[] = [];

    const queue: string[] = [sourceId];
    while (queue.length > 0) {
      const current = queue.shift()!;
      for (const edge of this.edges) {
        if (edge.sourceId === current && !visitedNodes.has(edge.targetId)) {
          visitedNodes.add(edge.targetId);
          resultEdges.push(edge);
          queue.push(edge.targetId);
        }
      }
    }

    const resultNodes: LineageNode[] = [];
    for (const id of visitedNodes) {
      const node = this.nodes.get(id);
      if (node) resultNodes.push(node);
    }

    return { nodes: resultNodes, edges: resultEdges };
  }

  public traceMetricOrigin(metricCode: string): string[] {
    const targetKey = metricCode.startsWith('metric.') ? metricCode : `metric.${metricCode.toLowerCase()}`;
    const upstream = this.getUpstreamLineage(targetKey);
    return upstream.nodes.map((n) => `${n.type}:${n.id} (${n.name})`);
  }
}

export const dataLineageEngineService = new DataLineageEngineService();
