export type NodeType =
  | 'PROPERTY'
  | 'BUILDING'
  | 'FLOOR'
  | 'HVAC_ZONE'
  | 'ROOM'
  | 'EQUIPMENT'
  | 'METER'
  | 'SENSOR'
  | 'ACTUATOR';

export type RelationshipType =
  | 'LOCATED_IN'
  | 'SERVES'
  | 'FEEDS'
  | 'CONTROLS'
  | 'MONITORS'
  | 'DEPENDS_ON';

export interface BuildingGraphNode {
  id: string;
  propertyId: string;
  nodeType: NodeType;
  name: string;
  code: string;
  parentNodeId?: string;
  spatialLevel: number;
  metadata: Record<string, any>;
  status: 'ACTIVE' | 'MAINTENANCE' | 'INACTIVE';
  createdAt: string;
  updatedAt: string;
}

export interface BuildingGraphEdge {
  id: string;
  propertyId: string;
  sourceNodeId: string;
  targetNodeId: string;
  relationshipType: RelationshipType;
  metadata: Record<string, any>;
  createdAt: string;
}

// In-memory graph storage
const nodesMap = new Map<string, BuildingGraphNode>();
const edgesMap = new Map<string, BuildingGraphEdge>();

export function resetBuildingKnowledgeGraph(): void {
  nodesMap.clear();
  edgesMap.clear();
}

export function createGraphNode(params: {
  id: string;
  propertyId: string;
  nodeType: NodeType;
  name: string;
  code: string;
  parentNodeId?: string;
  spatialLevel?: number;
  metadata?: Record<string, any>;
  status?: 'ACTIVE' | 'MAINTENANCE' | 'INACTIVE';
}): BuildingGraphNode {
  if (params.parentNodeId && !nodesMap.has(params.parentNodeId)) {
    throw new Error(`Parent node with ID ${params.parentNodeId} does not exist`);
  }

  const now = new Date().toISOString();
  const node: BuildingGraphNode = {
    id: params.id,
    propertyId: params.propertyId,
    nodeType: params.nodeType,
    name: params.name,
    code: params.code,
    parentNodeId: params.parentNodeId,
    spatialLevel: params.spatialLevel ?? 0,
    metadata: params.metadata || {},
    status: params.status || 'ACTIVE',
    createdAt: now,
    updatedAt: now,
  };

  nodesMap.set(node.id, node);
  return node;
}

export function getGraphNode(id: string): BuildingGraphNode | null {
  return nodesMap.get(id) || null;
}

export function listNodesByProperty(propertyId: string, nodeType?: NodeType): BuildingGraphNode[] {
  const result: BuildingGraphNode[] = [];
  for (const node of nodesMap.values()) {
    if (node.propertyId === propertyId) {
      if (!nodeType || node.nodeType === nodeType) {
        result.push(node);
      }
    }
  }
  return result;
}

export function createGraphEdge(params: {
  id: string;
  propertyId: string;
  sourceNodeId: string;
  targetNodeId: string;
  relationshipType: RelationshipType;
  metadata?: Record<string, any>;
}): BuildingGraphEdge {
  const source = nodesMap.get(params.sourceNodeId);
  const target = nodesMap.get(params.targetNodeId);

  if (!source) throw new Error(`Source node ${params.sourceNodeId} not found`);
  if (!target) throw new Error(`Target node ${params.targetNodeId} not found`);

  // Multi-property isolation check
  if (source.propertyId !== params.propertyId || target.propertyId !== params.propertyId) {
    throw new Error(`Cannot create cross-property edge between ${source.propertyId} and ${target.propertyId}`);
  }

  // Prevent self-edges
  if (params.sourceNodeId === params.targetNodeId) {
    throw new Error('Self-referencing edges are not allowed in building topology');
  }

  // Cycle check for FEEDS / DEPENDS_ON relationships
  if (params.relationshipType === 'FEEDS' || params.relationshipType === 'DEPENDS_ON') {
    if (pathExists(params.targetNodeId, params.sourceNodeId, params.relationshipType)) {
      throw new Error(`Circular dependency detected: adding edge ${params.sourceNodeId} -> ${params.targetNodeId} would create a cycle`);
    }
  }

  const edge: BuildingGraphEdge = {
    id: params.id,
    propertyId: params.propertyId,
    sourceNodeId: params.sourceNodeId,
    targetNodeId: params.targetNodeId,
    relationshipType: params.relationshipType,
    metadata: params.metadata || {},
    createdAt: new Date().toISOString(),
  };

  edgesMap.set(edge.id, edge);
  return edge;
}

function pathExists(fromNodeId: string, toNodeId: string, relationshipType: RelationshipType): boolean {
  const visited = new Set<string>();
  const queue = [fromNodeId];

  while (queue.length > 0) {
    const current = queue.shift()!;
    if (current === toNodeId) return true;
    visited.add(current);

    for (const edge of edgesMap.values()) {
      if (edge.sourceNodeId === current && edge.relationshipType === relationshipType) {
        if (!visited.has(edge.targetNodeId)) {
          queue.push(edge.targetNodeId);
        }
      }
    }
  }
  return false;
}

export function listEdgesByProperty(propertyId: string): BuildingGraphEdge[] {
  const result: BuildingGraphEdge[] = [];
  for (const edge of edgesMap.values()) {
    if (edge.propertyId === propertyId) {
      result.push(edge);
    }
  }
  return result;
}

/**
 * Calculates downstream impacted area: traverses SERVES and FEEDS edges
 * to identify all affected zones, rooms, and sub-equipment.
 */
export function getImpactedArea(equipmentId: string): {
  impactedEquipment: BuildingGraphNode[];
  impactedZones: BuildingGraphNode[];
  impactedRooms: BuildingGraphNode[];
  allImpactedNodeIds: string[];
} {
  const visited = new Set<string>();
  const queue = [equipmentId];

  const impactedEquipment: BuildingGraphNode[] = [];
  const impactedZones: BuildingGraphNode[] = [];
  const impactedRooms: BuildingGraphNode[] = [];

  while (queue.length > 0) {
    const currId = queue.shift()!;
    visited.add(currId);

    for (const edge of edgesMap.values()) {
      if (edge.sourceNodeId === currId && (edge.relationshipType === 'SERVES' || edge.relationshipType === 'FEEDS')) {
        const targetId = edge.targetNodeId;
        if (!visited.has(targetId)) {
          visited.add(targetId);
          queue.push(targetId);

          const targetNode = nodesMap.get(targetId);
          if (targetNode) {
            if (targetNode.nodeType === 'ROOM') impactedRooms.push(targetNode);
            else if (targetNode.nodeType === 'HVAC_ZONE') impactedZones.push(targetNode);
            else if (targetNode.nodeType === 'EQUIPMENT') impactedEquipment.push(targetNode);
          }
        }
      }
    }
  }

  return {
    impactedEquipment,
    impactedZones,
    impactedRooms,
    allImpactedNodeIds: Array.from(visited).filter(id => id !== equipmentId),
  };
}

/**
 * Calculates upstream aggregate power load for a given space or equipment.
 */
export function calculateUpstreamEnergyLoad(spaceId: string): {
  totalEstimatedKw: number;
  feedingMeters: BuildingGraphNode[];
} {
  const feedingMeters: BuildingGraphNode[] = [];
  let totalEstimatedKw = 0;

  // Search backward across FEEDS or MONITORS edges
  for (const edge of edgesMap.values()) {
    if (edge.targetNodeId === spaceId && (edge.relationshipType === 'FEEDS' || edge.relationshipType === 'MONITORS')) {
      const sourceNode = nodesMap.get(edge.sourceNodeId);
      if (sourceNode && (sourceNode.nodeType === 'METER' || sourceNode.nodeType === 'EQUIPMENT')) {
        feedingMeters.push(sourceNode);
        const kw = sourceNode.metadata?.ratedKw || sourceNode.metadata?.currentKw || 0;
        totalEstimatedKw += Number(kw);
      }
    }
  }

  return {
    totalEstimatedKw,
    feedingMeters,
  };
}
