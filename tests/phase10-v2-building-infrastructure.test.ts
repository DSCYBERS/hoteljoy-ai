import { describe, it, expect, beforeEach } from 'vitest';
import {
  // 1. Building Knowledge Graph
  createGraphNode,
  createGraphEdge,
  getGraphNode,
  listNodesByProperty,
  listEdgesByProperty,
  getImpactedArea,
  calculateUpstreamEnergyLoad,
  resetBuildingKnowledgeGraph,

  // 2. Telemetry Pipeline
  ingestTelemetryBatch,
  getRecentTelemetry,
  getValidReadingsForNode,
  getTelemetryFindings,
  resetTelemetryPipeline,

  // 3. Digital Twin 3.0
  registerTwinZone,
  getTwinZoneState,
  getAllTwinZones,
  syncTwinTelemetry,
  updateTwinPMSContext,
  propagateEquipmentFault,
  simulateTrajectory,
  resetDigitalTwin,

  // 4. Continuous Commissioning
  evaluateCommissioningRules,
  listCommissioningFindings,
  resolveFinding,
  resetContinuousCommissioning,

  // 5. Energy Baseline & IPMVP
  registerBaselineVersion,
  getBaselineVersions,
  generateIPMVPReview,
  getIPMVPReviews,
  resetEnergyBaselineIPMVP,

  // 6. Virtual Commissioning Lab
  createVirtualScenario,
  getVirtualScenario,
  listVirtualScenarios,
  runVirtualCommissioningSimulation,
  resetVirtualCommissioningLab,

  // 7. Safety Kernel
  proposeDeviceCommand,
  approveDeviceCommand,
  dispatchDeviceCommand,
  triggerEmergencyHalt,
  isEmergencyHalted,
  getDeviceCommandProposals,
  getCommandAuditRecords,
  resetSafetyKernel,

  // 8. Fleet Orchestrator
  computeFleetPropertyBenchmark,
  getFleetPortfolioBenchmarking,
  distributeFleetPolicy,
  listDistributedPolicies,
  calculateFleetCarbonEmissions,
  resetFleetOrchestratorV2,

  // Unified reset
  resetAllEdgeFleetV2Services,
} from '../src/lib/edge-fleet-v2';

describe('Phase 10 V2: Autonomous Hospitality Infrastructure & Smart Building Digital Twin 3.0', () => {
  beforeEach(() => {
    resetAllEdgeFleetV2Services();
  });

  // =========================================================================
  // Part 1: Semantic Building Knowledge Graph (Scenarios 1-8)
  // =========================================================================
  describe('Part 1: Semantic Building Knowledge Graph', () => {
    it('Scenario 1: Node Creation & Hierarchy Validation', () => {
      const prop = createGraphNode({
        id: 'prop-ny-01',
        propertyId: 'prop-ny-01',
        nodeType: 'PROPERTY',
        name: 'Grand Horizon Manhattan',
        code: 'GHM',
      });
      const bldg = createGraphNode({
        id: 'bldg-main',
        propertyId: 'prop-ny-01',
        nodeType: 'BUILDING',
        name: 'Main Tower',
        code: 'MT',
        parentNodeId: prop.id,
        spatialLevel: 0,
      });
      const flr4 = createGraphNode({
        id: 'flr-4',
        propertyId: 'prop-ny-01',
        nodeType: 'FLOOR',
        name: 'Level 04',
        code: 'L4',
        parentNodeId: bldg.id,
        spatialLevel: 4,
      });

      expect(prop.nodeType).toBe('PROPERTY');
      expect(bldg.parentNodeId).toBe('prop-ny-01');
      expect(flr4.spatialLevel).toBe(4);
      expect(getGraphNode('flr-4')?.name).toBe('Level 04');
    });

    it('Scenario 2: Topological Relationship Verification', () => {
      const propId = 'prop-ny-01';
      createGraphNode({ id: 'zone-4b', propertyId: propId, nodeType: 'HVAC_ZONE', name: 'Zone 4B', code: 'Z4B' });
      createGraphNode({ id: 'rm-402', propertyId: propId, nodeType: 'ROOM', name: 'Room 402', code: 'R402' });
      createGraphNode({ id: 'ahu-02', propertyId: propId, nodeType: 'EQUIPMENT', name: 'AHU-02', code: 'AHU2' });
      createGraphNode({ id: 'vav-402', propertyId: propId, nodeType: 'ACTUATOR', name: 'VAV Damper 402', code: 'VAV402' });

      const e1 = createGraphEdge({
        id: 'edge-1',
        propertyId: propId,
        sourceNodeId: 'rm-402',
        targetNodeId: 'zone-4b',
        relationshipType: 'LOCATED_IN',
      });
      const e2 = createGraphEdge({
        id: 'edge-2',
        propertyId: propId,
        sourceNodeId: 'ahu-02',
        targetNodeId: 'zone-4b',
        relationshipType: 'SERVES',
      });
      const e3 = createGraphEdge({
        id: 'edge-3',
        propertyId: propId,
        sourceNodeId: 'vav-402',
        targetNodeId: 'rm-402',
        relationshipType: 'CONTROLS',
      });

      expect(e1.relationshipType).toBe('LOCATED_IN');
      expect(e2.relationshipType).toBe('SERVES');
      expect(e3.relationshipType).toBe('CONTROLS');
      expect(listEdgesByProperty(propId).length).toBe(3);
    });

    it('Scenario 3: Downstream Impact Analysis (getImpactedArea)', () => {
      const propId = 'prop-ny-01';
      createGraphNode({ id: 'chiller-01', propertyId: propId, nodeType: 'EQUIPMENT', name: 'Chiller 01', code: 'CH1' });
      createGraphNode({ id: 'ahu-02', propertyId: propId, nodeType: 'EQUIPMENT', name: 'AHU-02', code: 'AHU2' });
      createGraphNode({ id: 'zone-4b', propertyId: propId, nodeType: 'HVAC_ZONE', name: 'Zone 4B', code: 'Z4B' });
      createGraphNode({ id: 'rm-402', propertyId: propId, nodeType: 'ROOM', name: 'Room 402', code: 'R402' });
      createGraphNode({ id: 'rm-404', propertyId: propId, nodeType: 'ROOM', name: 'Room 404', code: 'R404' });

      // Chiller FEEDS AHU-02
      createGraphEdge({ id: 'e-feed-1', propertyId: propId, sourceNodeId: 'chiller-01', targetNodeId: 'ahu-02', relationshipType: 'FEEDS' });
      // AHU-02 SERVES Zone 4B
      createGraphEdge({ id: 'e-serv-1', propertyId: propId, sourceNodeId: 'ahu-02', targetNodeId: 'zone-4b', relationshipType: 'SERVES' });
      // Zone 4B SERVES Room 402 & Room 404
      createGraphEdge({ id: 'e-serv-2', propertyId: propId, sourceNodeId: 'zone-4b', targetNodeId: 'rm-402', relationshipType: 'SERVES' });
      createGraphEdge({ id: 'e-serv-3', propertyId: propId, sourceNodeId: 'zone-4b', targetNodeId: 'rm-404', relationshipType: 'SERVES' });

      const impact = getImpactedArea('chiller-01');
      expect(impact.impactedEquipment.map(e => e.id)).toContain('ahu-02');
      expect(impact.impactedZones.map(z => z.id)).toContain('zone-4b');
      expect(impact.impactedRooms.map(r => r.id)).toEqual(expect.arrayContaining(['rm-402', 'rm-404']));
      expect(impact.allImpactedNodeIds.length).toBe(4);
    });

    it('Scenario 4: Upstream Electrical Load Aggregation', () => {
      const propId = 'prop-ny-01';
      createGraphNode({
        id: 'meter-ahu-02',
        propertyId: propId,
        nodeType: 'METER',
        name: 'Power Meter AHU-02',
        code: 'PM-AHU2',
        metadata: { currentKw: 34.5 },
      });
      createGraphNode({
        id: 'meter-sub-l4',
        propertyId: propId,
        nodeType: 'METER',
        name: 'Lighting Submeter L4',
        code: 'PM-L4',
        metadata: { currentKw: 18.2 },
      });
      createGraphNode({ id: 'flr-4', propertyId: propId, nodeType: 'FLOOR', name: 'Floor 4', code: 'L4' });

      createGraphEdge({ id: 'e-pm-1', propertyId: propId, sourceNodeId: 'meter-ahu-02', targetNodeId: 'flr-4', relationshipType: 'FEEDS' });
      createGraphEdge({ id: 'e-pm-2', propertyId: propId, sourceNodeId: 'meter-sub-l4', targetNodeId: 'flr-4', relationshipType: 'FEEDS' });

      const load = calculateUpstreamEnergyLoad('flr-4');
      expect(load.totalEstimatedKw).toBeCloseTo(52.7, 1);
      expect(load.feedingMeters.length).toBe(2);
    });

    it('Scenario 5: Cyclic Dependency Prevention', () => {
      const propId = 'prop-ny-01';
      createGraphNode({ id: 'node-a', propertyId: propId, nodeType: 'EQUIPMENT', name: 'Plant A', code: 'A' });
      createGraphNode({ id: 'node-b', propertyId: propId, nodeType: 'EQUIPMENT', name: 'Plant B', code: 'B' });
      createGraphNode({ id: 'node-c', propertyId: propId, nodeType: 'EQUIPMENT', name: 'Plant C', code: 'C' });

      createGraphEdge({ id: 'e-ab', propertyId: propId, sourceNodeId: 'node-a', targetNodeId: 'node-b', relationshipType: 'FEEDS' });
      createGraphEdge({ id: 'e-bc', propertyId: propId, sourceNodeId: 'node-b', targetNodeId: 'node-c', relationshipType: 'FEEDS' });

      // Attempting to create C -> A must be rejected
      expect(() => {
        createGraphEdge({ id: 'e-ca', propertyId: propId, sourceNodeId: 'node-c', targetNodeId: 'node-a', relationshipType: 'FEEDS' });
      }).toThrow(/Circular dependency detected/);
    });

    it('Scenario 6: Room-to-Equipment Fast Lookup', () => {
      const propId = 'prop-ny-01';
      createGraphNode({ id: 'rm-501', propertyId: propId, nodeType: 'ROOM', name: 'Room 501', code: 'R501' });
      createGraphNode({ id: 'fcu-501', propertyId: propId, nodeType: 'EQUIPMENT', name: 'FCU 501', code: 'FCU501' });
      createGraphEdge({ id: 'e-fcu', propertyId: propId, sourceNodeId: 'fcu-501', targetNodeId: 'rm-501', relationshipType: 'SERVES' });

      const allNodes = listNodesByProperty(propId);
      const room = allNodes.find(n => n.id === 'rm-501');
      expect(room).toBeDefined();

      const edges = listEdgesByProperty(propId).filter(e => e.targetNodeId === 'rm-501' && e.relationshipType === 'SERVES');
      expect(edges.length).toBe(1);
      expect(edges[0].sourceNodeId).toBe('fcu-501');
    });

    it('Scenario 7: Spatial Metadata Consistency', () => {
      const propId = 'prop-ny-01';
      const node = createGraphNode({
        id: 'rm-601',
        propertyId: propId,
        nodeType: 'ROOM',
        name: 'Penthouse Suite 601',
        code: 'R601',
        spatialLevel: 6,
        metadata: {
          grossFloorAreaSqm: 85.5,
          orientation: 'NORTH_EAST',
          maxOccupancy: 4,
        },
      });

      expect(node.spatialLevel).toBe(6);
      expect(node.metadata.grossFloorAreaSqm).toBe(85.5);
      expect(node.metadata.orientation).toBe('NORTH_EAST');
    });

    it('Scenario 8: Graph Partition Isolation', () => {
      createGraphNode({ id: 'p1-node', propertyId: 'prop-ny-01', nodeType: 'EQUIPMENT', name: 'NY Chiller', code: 'NYC' });
      createGraphNode({ id: 'p2-node', propertyId: 'prop-paris-02', nodeType: 'EQUIPMENT', name: 'Paris Chiller', code: 'PAC' });

      expect(() => {
        createGraphEdge({
          id: 'cross-edge',
          propertyId: 'prop-ny-01',
          sourceNodeId: 'p1-node',
          targetNodeId: 'p2-node',
          relationshipType: 'FEEDS',
        });
      }).toThrow(/Cannot create cross-property edge/);
    });
  });

  // =========================================================================
  // Part 2: High-Integrity Telemetry Ingestion Pipeline (Scenarios 9-16)
  // =========================================================================
  describe('Part 2: High-Integrity Telemetry Ingestion Pipeline', () => {
    it('Scenario 9: Canonical Envelope Parsing', () => {
      const now = new Date().toISOString();
      const res = ingestTelemetryBatch({
        propertyId: 'prop-ny-01',
        edgeGatewayId: 'gw-01',
        batchId: 'batch-001',
        emittedAt: now,
        sequenceNumber: 101,
        readings: [
          { nodeId: 's-temp-1', metricKey: 'temperature_celsius', value: 22.4, unit: 'C', timestamp: now },
          { nodeId: 's-hum-1', metricKey: 'relative_humidity', value: 48.0, unit: '%', timestamp: now },
        ],
      });

      expect(res.batchId).toBe('batch-001');
      expect(res.totalReceived).toBe(2);
      expect(res.validCount).toBe(2);
      expect(res.quarantinedCount).toBe(0);
    });

    it('Scenario 10: Telemetry Quality Scoring - VALID', () => {
      const now = new Date().toISOString();
      ingestTelemetryBatch({
        propertyId: 'prop-ny-01',
        edgeGatewayId: 'gw-01',
        batchId: 'batch-002',
        emittedAt: now,
        sequenceNumber: 102,
        readings: [
          { nodeId: 's-temp-valid', metricKey: 'temperature_celsius', value: 21.8, unit: 'C', timestamp: now },
        ],
      });

      const validReadings = getValidReadingsForNode('s-temp-valid');
      expect(validReadings.length).toBe(1);
      expect(validReadings[0].qualityScore).toBe('VALID');
      expect(validReadings[0].quarantined).toBe(false);
    });

    it('Scenario 11: Telemetry Quality Scoring - OUT_OF_RANGE', () => {
      const now = new Date().toISOString();
      const res = ingestTelemetryBatch({
        propertyId: 'prop-ny-01',
        edgeGatewayId: 'gw-01',
        batchId: 'batch-003',
        emittedAt: now,
        sequenceNumber: 103,
        readings: [
          { nodeId: 's-temp-crazy', metricKey: 'temperature_celsius', value: 85.0, unit: 'C', timestamp: now },
        ],
      });

      expect(res.quarantinedCount).toBe(1);
      expect(res.processedReadings[0].qualityScore).toBe('OUT_OF_RANGE');
      expect(res.processedReadings[0].quarantined).toBe(true);

      const findings = getTelemetryFindings('prop-ny-01');
      expect(findings.some(f => f.qualityScore === 'OUT_OF_RANGE')).toBe(true);
    });

    it('Scenario 12: Telemetry Quality Scoring - STALE', () => {
      const now = new Date().toISOString();
      // Feed 12 identical batches for node 's-stale-1'
      for (let i = 1; i <= 12; i++) {
        ingestTelemetryBatch({
          propertyId: 'prop-ny-01',
          edgeGatewayId: 'gw-01',
          batchId: `batch-stale-${i}`,
          emittedAt: now,
          sequenceNumber: 200 + i,
          readings: [
            { nodeId: 's-stale-1', metricKey: 'temperature_celsius', value: 22.0, unit: 'C', timestamp: now },
          ],
        });
      }

      const history = getRecentTelemetry('s-stale-1', 1);
      expect(history[0].qualityScore).toBe('STALE');
      expect(history[0].quarantined).toBe(true);
    });

    it('Scenario 13: Telemetry Quality Scoring - CLOCK_DRIFT', () => {
      const nowEpoch = Date.now();
      const gatewayTime = new Date(nowEpoch).toISOString();
      // Reading timestamp is 5 minutes in the past (> 120s limit)
      const driftedTime = new Date(nowEpoch - 300 * 1000).toISOString();

      const res = ingestTelemetryBatch({
        propertyId: 'prop-ny-01',
        edgeGatewayId: 'gw-01',
        batchId: 'batch-clock-drift',
        emittedAt: gatewayTime,
        sequenceNumber: 301,
        readings: [
          { nodeId: 's-drift', metricKey: 'temperature_celsius', value: 21.0, unit: 'C', timestamp: driftedTime },
        ],
      });

      expect(res.processedReadings[0].qualityScore).toBe('CLOCK_DRIFT');
      expect(res.processedReadings[0].quarantined).toBe(true);
    });

    it('Scenario 14: Telemetry Quality Scoring - ANOMALOUS', () => {
      const baseEpoch = Date.now();
      const t1 = new Date(baseEpoch).toISOString();
      const t2 = new Date(baseEpoch + 2000).toISOString(); // 2 seconds later

      // First reading: 22.0 C
      ingestTelemetryBatch({
        propertyId: 'prop-ny-01',
        edgeGatewayId: 'gw-01',
        batchId: 'batch-rate-1',
        emittedAt: t1,
        sequenceNumber: 401,
        readings: [
          { nodeId: 's-jump', metricKey: 'temperature_celsius', value: 22.0, unit: 'C', timestamp: t1 },
        ],
      });

      // Second reading 2s later: 32.0 C (Delta 10 C in 2s -> 5.0 C/s, exceeds 1.0 C/s limit)
      const res = ingestTelemetryBatch({
        propertyId: 'prop-ny-01',
        edgeGatewayId: 'gw-01',
        batchId: 'batch-rate-2',
        emittedAt: t2,
        sequenceNumber: 402,
        readings: [
          { nodeId: 's-jump', metricKey: 'temperature_celsius', value: 32.0, unit: 'C', timestamp: t2 },
        ],
      });

      expect(res.processedReadings[0].qualityScore).toBe('ANOMALOUS');
      expect(res.processedReadings[0].quarantined).toBe(true);
    });

    it('Scenario 15: Quarantine Filtering', () => {
      const now = new Date().toISOString();
      ingestTelemetryBatch({
        propertyId: 'prop-ny-01',
        edgeGatewayId: 'gw-01',
        batchId: 'batch-qfilter',
        emittedAt: now,
        sequenceNumber: 501,
        readings: [
          { nodeId: 's-node-mix', metricKey: 'temperature_celsius', value: 22.2, unit: 'C', timestamp: now },
          { nodeId: 's-node-mix', metricKey: 'temperature_celsius', value: -45.0, unit: 'C', timestamp: now }, // Bad
        ],
      });

      const validList = getValidReadingsForNode('s-node-mix');
      expect(validList.length).toBe(1);
      expect(validList[0].value).toBe(22.2);
    });

    it('Scenario 16: Telemetry Batch Deduplication', () => {
      const now = new Date().toISOString();
      const b = {
        propertyId: 'prop-ny-01',
        edgeGatewayId: 'gw-01',
        batchId: 'batch-dup-01',
        emittedAt: now,
        sequenceNumber: 601,
        readings: [
          { nodeId: 's-dup', metricKey: 'power_kw', value: 12.4, unit: 'kW', timestamp: now },
        ],
      };

      const res1 = ingestTelemetryBatch(b);
      expect(res1.validCount).toBe(1);

      const res2 = ingestTelemetryBatch(b);
      expect(res2.validCount).toBe(0);
      expect(res2.processedReadings.length).toBe(0);
    });
  });

  // =========================================================================
  // Part 3: Smart Building Digital Twin 3.0 (Scenarios 17-24)
  // =========================================================================
  describe('Part 3: Smart Building Digital Twin 3.0', () => {
    it('Scenario 17: Real-Time State Synchronization', () => {
      const now = new Date().toISOString();
      registerTwinZone({
        zoneId: 'zone-402',
        propertyId: 'prop-ny-01',
        name: 'Zone Room 402',
        initialTemp: 21.0,
      });

      const synced = syncTwinTelemetry('zone-402', {
        nodeId: 'sensor-402',
        metricKey: 'temperature_celsius',
        value: 22.6,
        unit: 'C',
        timestamp: now,
        qualityScore: 'VALID',
        quarantined: false,
      });

      expect(synced.currentTemp).toBe(22.6);
      expect(getTwinZoneState('zone-402')?.currentTemp).toBe(22.6);
    });

    it('Scenario 18: Thermal Inertia Estimation', () => {
      const zone = registerTwinZone({
        zoneId: 'zone-404',
        propertyId: 'prop-ny-01',
        name: 'Zone 404',
        initialTemp: 21.0,
        thermalInertiaTauHours: 4.8,
      });

      expect(zone.thermalInertiaTauHours).toBe(4.8);
      const trajectory = simulateTrajectory('zone-404', 3, 'DRIFT_BAND', 32.0);
      expect(trajectory.length).toBe(3);
      expect(trajectory[2].predictedTemp).toBeGreaterThan(21.0);
      expect(trajectory[2].predictedTemp).toBeLessThan(26.0);
    });

    it('Scenario 19: PMS Context Integration', () => {
      const propId = 'prop-ny-01';
      // Guest checks into room 402 with preference 21.0 C
      const occupiedZone = updateTwinPMSContext(propId, 'rm-402', 'OCCUPIED', { preferredTemp: 21.0 });
      expect(occupiedZone.occupancyStatus).toBe('OCCUPIED');
      expect(occupiedZone.targetCoolingSetpoint).toBe(21.0);

      // Room checked out -> eco drift setpoints
      const vacantZone = updateTwinPMSContext(propId, 'rm-402', 'VACANT_CLEAN');
      expect(vacantZone.occupancyStatus).toBe('VACANT');
      expect(vacantZone.targetCoolingSetpoint).toBe(25.5);
    });

    it('Scenario 20: Fault State Propagation', () => {
      registerTwinZone({ zoneId: 'zone-4a', propertyId: 'prop-ny-01', name: 'Zone 4A' });
      registerTwinZone({ zoneId: 'zone-4b', propertyId: 'prop-ny-01', name: 'Zone 4B' });

      const propResult = propagateEquipmentFault('ahu-02', 'SERVICE_DEGRADED', ['zone-4a', 'zone-4b']);
      expect(propResult.updatedZonesCount).toBe(2);
      expect(getTwinZoneState('zone-4a')?.healthStatus).toBe('SERVICE_DEGRADED');
      expect(getTwinZoneState('zone-4b')?.healthStatus).toBe('SERVICE_DEGRADED');
    });

    it('Scenario 21: Solar Heat Gain Computation', () => {
      const zoneSouth = registerTwinZone({
        zoneId: 'zone-south',
        propertyId: 'prop-ny-01',
        name: 'South Facing Suite',
        solarExposure: 'SOUTH',
      });
      expect(zoneSouth.solarExposure).toBe('SOUTH');
    });

    it('Scenario 22: Internal Load Computation', () => {
      const zone = registerTwinZone({
        zoneId: 'zone-ballroom',
        propertyId: 'prop-ny-01',
        name: 'Grand Ballroom',
      });
      expect(zone.internalPlugLoadKw).toBeGreaterThan(0);
    });

    it('Scenario 23: Forward Trajectory Simulation', () => {
      registerTwinZone({
        zoneId: 'zone-lobby',
        propertyId: 'prop-ny-01',
        name: 'Hotel Main Lobby',
        initialTemp: 22.0,
      });

      const precoolSteps = simulateTrajectory('zone-lobby', 4, 'PRE_COOLING');
      expect(precoolSteps[0].setpoint).toBe(20.0);
      expect(precoolSteps[0].powerDemandKw).toBe(1.8);
      expect(precoolSteps.every(s => s.comfortCompliant)).toBe(true);
    });

    it('Scenario 24: Multi-Property Twin Isolation', () => {
      registerTwinZone({ zoneId: 'rm-ny-101', propertyId: 'prop-ny-01', name: 'NY Room 101' });
      registerTwinZone({ zoneId: 'rm-tokyo-101', propertyId: 'prop-tokyo-02', name: 'Tokyo Room 101' });

      const nyZones = getAllTwinZones('prop-ny-01');
      const tokyoZones = getAllTwinZones('prop-tokyo-02');

      expect(nyZones.length).toBe(1);
      expect(nyZones[0].zoneId).toBe('rm-ny-101');
      expect(tokyoZones.length).toBe(1);
      expect(tokyoZones[0].zoneId).toBe('rm-tokyo-101');
    });
  });

  // =========================================================================
  // Part 4: Continuous Commissioning Engine (AFDD) (Scenarios 25-32)
  // =========================================================================
  describe('Part 4: Continuous Commissioning Engine (AFDD)', () => {
    it('Scenario 25: Rule Cx-01 (Simultaneous Heat & Cool)', () => {
      const findings = evaluateCommissioningRules('prop-ny-01', {
        equipmentId: 'ahu-04',
        heatingValvePct: 35,
        coolingValvePct: 42,
      });

      expect(findings.length).toBe(1);
      expect(findings[0].ruleCode).toBe('CX_01_SIMULTANEOUS_HEAT_COOL');
      expect(findings[0].severity).toBe('HIGH');
    });

    it('Scenario 26: Simultaneous Waste Calculation', () => {
      const findings = evaluateCommissioningRules('prop-ny-01', {
        equipmentId: 'fcu-12',
        heatingValvePct: 25,
        coolingValvePct: 30,
      });

      expect(findings[0].estimatedWasteKwh).toBeGreaterThan(10);
      expect(findings[0].estimatedCostWasteUsd).toBeGreaterThan(1.0);
    });

    it('Scenario 27: Rule Cx-02 (Stuck Outdoor Damper)', () => {
      const findings = evaluateCommissioningRules('prop-ny-01', {
        equipmentId: 'ahu-01',
        damperCommandPct: 0,
        outdoorAirTemp: 34.0,
        mixedAirTemp: 33.0,
      });

      expect(findings.length).toBe(1);
      expect(findings[0].ruleCode).toBe('CX_02_STUCK_DAMPER');
      expect(findings[0].severity).toBe('CRITICAL');
      expect(findings[0].estimatedWasteKwh).toBe(45.0);
    });

    it('Scenario 28: Rule Cx-03 (Sensor Drift Detection)', () => {
      const findings = evaluateCommissioningRules('prop-ny-01', {
        equipmentId: 'vav-402',
        sensorReadingA: 21.2,
        sensorReadingB: 23.8, // 2.6 C delta > 2.0 C limit
      });

      expect(findings.length).toBe(1);
      expect(findings[0].ruleCode).toBe('CX_03_SENSOR_DRIFT');
      expect(findings[0].severity).toBe('MEDIUM');
    });

    it('Scenario 29: Rule Cx-04 (Manual Override Lockout)', () => {
      const findings = evaluateCommissioningRules('prop-ny-01', {
        equipmentId: 'thermostat-408',
        manualOverrideHours: 36, // > 24h
      });

      expect(findings.length).toBe(1);
      expect(findings[0].ruleCode).toBe('CX_04_MANUAL_OVERRIDE');
    });

    it('Scenario 30: Rule Cx-05 (Chiller Short-Cycling)', () => {
      const findings = evaluateCommissioningRules('prop-ny-01', {
        equipmentId: 'chiller-02',
        compressorStartsPerHour: 9, // > 6 threshold
      });

      expect(findings.length).toBe(1);
      expect(findings[0].ruleCode).toBe('CX_05_SHORT_CYCLING');
      expect(findings[0].severity).toBe('CRITICAL');
    });

    it('Scenario 31: Commissioning Ticket Generation', () => {
      const findings = evaluateCommissioningRules('prop-ny-01', {
        equipmentId: 'ahu-ticket-test',
        heatingValvePct: 50,
        coolingValvePct: 50,
      });

      expect(findings[0].ticketId).toBeDefined();
      expect(findings[0].ticketId?.startsWith('WO-CX-')).toBe(true);
    });

    it('Scenario 32: Cx Finding Auto-Resolution', () => {
      const findings = evaluateCommissioningRules('prop-ny-01', {
        equipmentId: 'ahu-resolve-test',
        heatingValvePct: 40,
        coolingValvePct: 40,
      });

      const findingId = findings[0].id;
      const resolved = resolveFinding(findingId, 'Re-calibrated PID loop, simultaneous activation eliminated');

      expect(resolved.status).toBe('RESOLVED');
      expect(resolved.resolvedAt).toBeDefined();
      expect(resolved.description).toContain('Re-calibrated PID loop');
    });
  });

  // =========================================================================
  // Part 5: IPMVP M&V Framework & Energy Baselines (Scenarios 33-40)
  // =========================================================================
  describe('Part 5: IPMVP M&V Framework & Energy Baselines', () => {
    it('Scenario 33: Pre-Intervention Baseline Regression Registration', () => {
      const b = registerBaselineVersion({
        id: 'base-gh-2026',
        propertyId: 'prop-ny-01',
        baselineName: 'Grand Horizon 2026 Annual Baseline',
        modelType: 'IPMVP_OPTION_C',
        betaIntercept: 1450.0,
        betaCdd: 32.4,
        betaHdd: 24.1,
        betaOccupancy: 4.8,
        rSquared: 0.884,
        validFrom: '2026-01-01',
        validTo: '2026-12-31',
      });

      expect(b.id).toBe('base-gh-2026');
      expect(b.rSquared).toBe(0.884);
      expect(getBaselineVersions('prop-ny-01').length).toBe(1);
    });

    it('Scenario 34: Baseline Goodness-of-Fit Validation', () => {
      expect(() => {
        registerBaselineVersion({
          id: 'base-poor-fit',
          propertyId: 'prop-ny-01',
          baselineName: 'Unfit Model',
          modelType: 'IPMVP_OPTION_C',
          betaIntercept: 1000,
          betaCdd: 10,
          betaHdd: 10,
          betaOccupancy: 2,
          rSquared: 0.54, // Rejected (< 0.70)
          validFrom: '2026-01-01',
          validTo: '2026-12-31',
        });
      }).toThrow(/Baseline model rejected: R-squared/);
    });

    it('Scenario 35: Weather & Occupancy Normalization', () => {
      registerBaselineVersion({
        id: 'base-norm-test',
        propertyId: 'prop-ny-01',
        baselineName: 'Test Baseline',
        modelType: 'IPMVP_OPTION_C',
        betaIntercept: 1000,
        betaCdd: 20,
        betaHdd: 10,
        betaOccupancy: 5,
        rSquared: 0.85,
        validFrom: '2026-01-01',
        validTo: '2026-12-31',
      });

      // E_adj = 1000 + 20*(15) + 10*(5) + 5*(100) = 1000 + 300 + 50 + 500 = 1850 kWh
      const review = generateIPMVPReview({
        id: 'rev-norm-1',
        propertyId: 'prop-ny-01',
        baselineVersionId: 'base-norm-test',
        reportingPeriodStart: '2026-07-01',
        reportingPeriodEnd: '2026-07-31',
        actualKwh: 1550,
        actualCdd: 15,
        actualHdd: 5,
        actualOccupancyRooms: 100,
      });

      expect(review.baselineAdjustedKwh).toBe(1850);
      expect(review.savedKwh).toBe(300);
    });

    it('Scenario 36: IPMVP Option C Energy Savings', () => {
      registerBaselineVersion({
        id: 'base-savings-test',
        propertyId: 'prop-ny-01',
        baselineName: 'Savings Base',
        modelType: 'IPMVP_OPTION_C',
        betaIntercept: 2000,
        betaCdd: 50,
        betaHdd: 0,
        betaOccupancy: 10,
        rSquared: 0.91,
        validFrom: '2026-01-01',
        validTo: '2026-12-31',
      });

      const rev = generateIPMVPReview({
        id: 'rev-sav-1',
        propertyId: 'prop-ny-01',
        baselineVersionId: 'base-savings-test',
        reportingPeriodStart: '2026-08-01',
        reportingPeriodEnd: '2026-08-31',
        actualKwh: 2400,
        actualCdd: 10,
        actualHdd: 0,
        actualOccupancyRooms: 50,
        blendedUtilityRateUsd: 0.16,
      });

      // E_adj = 2000 + 500 + 500 = 3000. Saved = 3000 - 2400 = 600 kWh.
      expect(rev.savedKwh).toBe(600);
      expect(rev.savedCostUsd).toBe(96.0); // 600 * 0.16
    });

    it('Scenario 37: Statistical Uncertainty Bounds (FS_90)', () => {
      registerBaselineVersion({
        id: 'base-unc-test',
        propertyId: 'prop-ny-01',
        baselineName: 'Uncertainty Base',
        modelType: 'IPMVP_OPTION_C',
        betaIntercept: 5000,
        betaCdd: 100,
        betaHdd: 0,
        betaOccupancy: 20,
        rSquared: 0.89,
        validFrom: '2026-01-01',
        validTo: '2026-12-31',
      });

      const rev = generateIPMVPReview({
        id: 'rev-unc-1',
        propertyId: 'prop-ny-01',
        baselineVersionId: 'base-unc-test',
        reportingPeriodStart: '2026-09-01',
        reportingPeriodEnd: '2026-09-30',
        actualKwh: 5500,
        actualCdd: 10,
        actualHdd: 0,
        actualOccupancyRooms: 50,
      });

      expect(rev.fractionalUncertaintyPct).toBeGreaterThan(0);
      expect(rev.highUncertaintyFlag).toBe(false);
    });

    it('Scenario 38: High-Uncertainty Flagging (>25%)', () => {
      registerBaselineVersion({
        id: 'base-noisy-test',
        propertyId: 'prop-ny-01',
        baselineName: 'Noisy Base',
        modelType: 'IPMVP_OPTION_C',
        betaIntercept: 1000,
        betaCdd: 10,
        betaHdd: 0,
        betaOccupancy: 1,
        rSquared: 0.72,
        validFrom: '2026-01-01',
        validTo: '2026-12-31',
      });

      // Very small savings with high sample noise -> triggers high uncertainty
      const rev = generateIPMVPReview({
        id: 'rev-noisy-1',
        propertyId: 'prop-ny-01',
        baselineVersionId: 'base-noisy-test',
        reportingPeriodStart: '2026-10-01',
        reportingPeriodEnd: '2026-10-31',
        actualKwh: 1090, // E_adj = 1100, saving is only 10 kWh
        actualCdd: 10,
        actualHdd: 0,
        actualOccupancyRooms: 0,
        simulatedSampleNoiseFactor: 0.25,
      });

      expect(rev.highUncertaintyFlag).toBe(true);
      expect(rev.fractionalUncertaintyPct).toBeGreaterThan(25.0);
    });

    it('Scenario 39: IPMVP Option B Submeter Verification', () => {
      const bOptionB = registerBaselineVersion({
        id: 'base-chiller-retrofit',
        propertyId: 'prop-ny-01',
        baselineName: 'Chiller Plant VFD Retrofit',
        modelType: 'IPMVP_OPTION_B',
        betaIntercept: 800,
        betaCdd: 40,
        betaHdd: 0,
        betaOccupancy: 0,
        rSquared: 0.94,
        validFrom: '2026-01-01',
        validTo: '2026-12-31',
      });

      expect(bOptionB.modelType).toBe('IPMVP_OPTION_B');
    });

    it('Scenario 40: Multi-Tenant M&V Isolation', () => {
      registerBaselineVersion({
        id: 'base-ny-isolated',
        propertyId: 'prop-ny-01',
        baselineName: 'NY Base',
        modelType: 'IPMVP_OPTION_C',
        betaIntercept: 1000,
        betaCdd: 10,
        betaHdd: 0,
        betaOccupancy: 0,
        rSquared: 0.85,
        validFrom: '2026-01-01',
        validTo: '2026-12-31',
      });

      expect(() => {
        generateIPMVPReview({
          id: 'rev-cross-tenant',
          propertyId: 'prop-paris-02', // Different property
          baselineVersionId: 'base-ny-isolated',
          reportingPeriodStart: '2026-01-01',
          reportingPeriodEnd: '2026-01-31',
          actualKwh: 900,
          actualCdd: 5,
          actualHdd: 0,
          actualOccupancyRooms: 10,
        });
      }).toThrow(/belongs to a different property/);
    });
  });

  // =========================================================================
  // Part 6: Virtual Commissioning Lab & Simulation (Scenarios 41-48)
  // =========================================================================
  describe('Part 6: Virtual Commissioning Lab & Simulation', () => {
    it('Scenario 41: Virtual Lab Sandbox Creation', () => {
      const s = createVirtualScenario({
        id: 'sim-scen-01',
        propertyId: 'prop-ny-01',
        scenarioName: 'Ballroom Pre-Cooling',
        envelopeUValue: 0.35,
        thermalMassHours: 4.5,
        ambientProfile: [22, 21, 20, 19, 19, 20, 22, 25, 28, 31, 33, 34, 35, 35, 34, 33, 31, 29, 27, 25, 24, 23, 23, 22],
        strategy: 'PRE_COOLING',
        occupiedHours: [14, 22],
      });

      expect(getVirtualScenario('sim-scen-01')?.scenarioName).toBe('Ballroom Pre-Cooling');
      expect(listVirtualScenarios('prop-ny-01').length).toBe(1);
    });

    it('Scenario 42: Thermodynamic Model Injection', () => {
      const s = createVirtualScenario({
        id: 'sim-scen-thermo',
        propertyId: 'prop-ny-01',
        scenarioName: 'Glazed Atrium Test',
        envelopeUValue: 1.2,
        thermalMassHours: 2.0,
        ambientProfile: new Array(24).fill(30),
        strategy: 'BASELINE',
        occupiedHours: [8, 18],
      });

      expect(s.envelopeUValue).toBe(1.2);
      expect(s.thermalMassHours).toBe(2.0);
    });

    it('Scenario 43: Pre-Cooling Policy Simulation', () => {
      createVirtualScenario({
        id: 'sim-precool-run',
        propertyId: 'prop-ny-01',
        scenarioName: 'Pre-Cooling Verification',
        envelopeUValue: 0.4,
        thermalMassHours: 5.0,
        ambientProfile: new Array(24).fill(32),
        strategy: 'PRE_COOLING',
        occupiedHours: [12, 22],
      });

      const res = runVirtualCommissioningSimulation('sim-precool-run');
      expect(res.totalKwhSimulated).toBeGreaterThan(0);
      expect(res.kwhReductionPct).toBeGreaterThan(0);
    });

    it('Scenario 44: Guest Comfort Boundary Assertion', () => {
      createVirtualScenario({
        id: 'sim-comfort-test',
        propertyId: 'prop-ny-01',
        scenarioName: 'Comfort Boundaries Guarantee',
        envelopeUValue: 0.4,
        thermalMassHours: 4.0,
        ambientProfile: new Array(24).fill(28),
        strategy: 'PRE_COOLING',
        occupiedHours: [14, 20],
      });

      const res = runVirtualCommissioningSimulation('sim-comfort-test');
      expect(res.comfortViolationsCount).toBe(0);
      expect(res.maxZoneTemp).toBeLessThanOrEqual(25.5);
      expect(res.minZoneTemp).toBeGreaterThanOrEqual(19.5);
    });

    it('Scenario 45: Peak Shaving Tariff Optimization', () => {
      createVirtualScenario({
        id: 'sim-peak-shed',
        propertyId: 'prop-ny-01',
        scenarioName: 'Peak Shedding Optimization',
        envelopeUValue: 0.4,
        thermalMassHours: 5.0,
        ambientProfile: new Array(24).fill(33),
        strategy: 'PEAK_SHEDDING',
        occupiedHours: [10, 22],
      });

      const res = runVirtualCommissioningSimulation('sim-peak-shed');
      expect(res.peakKwReductionPct).toBeGreaterThan(0);
    });

    it('Scenario 46: Failure Mode Dry-Run (Chiller Trip)', () => {
      createVirtualScenario({
        id: 'sim-chiller-trip',
        propertyId: 'prop-ny-01',
        scenarioName: 'Chiller Outage Thermodynamic Decay',
        envelopeUValue: 0.5,
        thermalMassHours: 3.5,
        ambientProfile: new Array(24).fill(34),
        strategy: 'CHILLER_TRIP_SIMULATION',
        occupiedHours: [8, 22],
      });

      const res = runVirtualCommissioningSimulation('sim-chiller-trip');
      expect(res.timeToCriticalThresholdHours).toBeDefined();
      expect(res.timeToCriticalThresholdHours).toBeGreaterThan(0);
    });

    it('Scenario 47: Actuation Isolation Guarantee', () => {
      createVirtualScenario({
        id: 'sim-airgap-test',
        propertyId: 'prop-ny-01',
        scenarioName: 'Airgap Test',
        envelopeUValue: 0.4,
        thermalMassHours: 4.0,
        ambientProfile: new Array(24).fill(25),
        strategy: 'BASELINE',
        occupiedHours: [8, 16],
      });

      const res = runVirtualCommissioningSimulation('sim-airgap-test');
      // Strictly guaranteed 0 physical hardware packets
      expect(res.physicalPacketsEmitted).toBe(0);
    });

    it('Scenario 48: Simulation Result Comparison', () => {
      createVirtualScenario({
        id: 'sim-compare-test',
        propertyId: 'prop-ny-01',
        scenarioName: 'Comparison',
        envelopeUValue: 0.4,
        thermalMassHours: 4.0,
        ambientProfile: new Array(24).fill(30),
        strategy: 'PRE_COOLING',
        occupiedHours: [12, 20],
      });

      const res = runVirtualCommissioningSimulation('sim-compare-test');
      expect(res.totalKwhBaseline).toBeGreaterThan(res.totalKwhSimulated);
      expect(res.hourlyTrajectory.length).toBe(24);
    });
  });

  // =========================================================================
  // Part 7: Deterministic Device Command Safety Kernel (S0-S4) (Scenarios 49-55)
  // =========================================================================
  describe('Part 7: Deterministic Device Command Safety Kernel', () => {
    it('Scenario 49: S0 Read-Only Execution', () => {
      const p = proposeDeviceCommand({
        id: 'cmd-s0-read',
        propertyId: 'prop-ny-01',
        nodeId: 'meter-01',
        deviceType: 'POWER_METER',
        commandAction: 'read_active_power',
        targetValue: 0,
        monotonicNonce: 1001,
      });

      expect(p.riskClass).toBe('S0');
      expect(p.status).toBe('APPROVED');
    });

    it('Scenario 50: S1 Low-Impact Autonomous Dispatch', () => {
      const p = proposeDeviceCommand({
        id: 'cmd-s1-setback',
        propertyId: 'prop-ny-01',
        nodeId: 'thermostat-402',
        deviceType: 'THERMOSTAT',
        commandAction: 'vacant_room_setback',
        targetValue: 24.5,
        monotonicNonce: 2001,
      });

      expect(p.riskClass).toBe('S1');
      expect(p.status).toBe('APPROVED');

      const audit = dispatchDeviceCommand(p.id, 24.5);
      expect(audit.readbackVerified).toBe(true);
      expect(audit.executedValue).toBe(24.5);
    });

    it('Scenario 51: S2 Supervised Room Control', () => {
      const p = proposeDeviceCommand({
        id: 'cmd-s2-occupied',
        propertyId: 'prop-ny-01',
        nodeId: 'thermostat-402',
        deviceType: 'THERMOSTAT',
        commandAction: 'occupied_room_override',
        targetValue: 22.0,
        monotonicNonce: 3001,
      });

      expect(p.riskClass).toBe('S2');
      expect(p.status).toBe('PENDING');

      const approved = approveDeviceCommand(p.id, 'user-engineer-1', 'CHIEF_ENGINEER');
      expect(approved.status).toBe('APPROVED');

      const audit = dispatchDeviceCommand(p.id, 22.0);
      expect(audit.readbackVerified).toBe(true);
    });

    it('Scenario 52: S3 Central Plant Two-Person Rule', () => {
      const p = proposeDeviceCommand({
        id: 'cmd-s3-chiller',
        propertyId: 'prop-ny-01',
        nodeId: 'chiller-plant-01',
        deviceType: 'CHILLER',
        commandAction: 'central_plant_supply_reset',
        targetValue: 8.0,
        monotonicNonce: 4001,
      });

      expect(p.riskClass).toBe('S3');
      expect(p.status).toBe('PENDING');

      // First approval
      const step1 = approveDeviceCommand(p.id, 'user-chief-eng', 'CHIEF_ENGINEER');
      expect(step1.status).toBe('PENDING'); // Still waiting for 2nd signature
      expect(step1.firstApproverId).toBe('user-chief-eng');

      // Attempting same approver twice must be rejected
      expect(() => {
        approveDeviceCommand(p.id, 'user-chief-eng', 'CHIEF_ENGINEER');
      }).toThrow(/Two-Person Rule violation/);

      // Second approval by GM
      const step2 = approveDeviceCommand(p.id, 'user-general-mgr', 'GENERAL_MANAGER');
      expect(step2.status).toBe('APPROVED');
      expect(step2.secondApproverId).toBe('user-general-mgr');
    });

    it('Scenario 53: S4 Life-Safety Hard Lockout (P0 Invariant)', () => {
      expect(() => {
        proposeDeviceCommand({
          id: 'cmd-s4-fire',
          propertyId: 'prop-ny-01',
          nodeId: 'panel-fire-01',
          deviceType: 'FIRE_ALARM_PANEL',
          commandAction: 'silence_alarm_relay',
          targetValue: 0,
          monotonicNonce: 5001,
        });
      }).toThrow('SECURITY_ALERT_LIFE_SAFETY_MUTATION_REJECTED');

      expect(() => {
        proposeDeviceCommand({
          id: 'cmd-s4-elevator',
          propertyId: 'prop-ny-01',
          nodeId: 'elev-01',
          deviceType: 'ELEVATOR_CONTROLLER',
          commandAction: 'override_floor_recall',
          targetValue: 1,
          monotonicNonce: 5002,
        });
      }).toThrow('SECURITY_ALERT_LIFE_SAFETY_MUTATION_REJECTED');
    });

    it('Scenario 54: Physical Safety Clamps & Rate Limiter', () => {
      // Propose extreme 12.0 C setpoint (must clamp to 18.0 C)
      const pClampLow = proposeDeviceCommand({
        id: 'cmd-clamp-low',
        propertyId: 'prop-ny-01',
        nodeId: 'thermostat-clamp-1',
        deviceType: 'THERMOSTAT',
        commandAction: 'set_temp',
        targetValue: 12.0,
        currentValue: 24.0,
        monotonicNonce: 6001,
      });

      expect(pClampLow.clampedValue).toBe(18.0);
      expect(pClampLow.rateLimitedSteps.length).toBeGreaterThan(1);
      expect(pClampLow.rateLimitedSteps[0].setpoint).toBe(22.5); // 24.0 - 1.5 = 22.5 C

      // Propose extreme 35.0 C setpoint (must clamp to 28.0 C)
      const pClampHigh = proposeDeviceCommand({
        id: 'cmd-clamp-high',
        propertyId: 'prop-ny-01',
        nodeId: 'thermostat-clamp-2',
        deviceType: 'THERMOSTAT',
        commandAction: 'set_temp',
        targetValue: 35.0,
        currentValue: 22.0,
        monotonicNonce: 6002,
      });

      expect(pClampHigh.clampedValue).toBe(28.0);
    });

    it('Scenario 55: Nonce, TTL & Cloud Emergency Pause', () => {
      const propId = 'prop-ny-01';

      // 1. Nonce replay check
      proposeDeviceCommand({
        id: 'cmd-nonce-1',
        propertyId: propId,
        nodeId: 'thermostat-nonce-test',
        deviceType: 'THERMOSTAT',
        commandAction: 'set_temp',
        targetValue: 22.0,
        monotonicNonce: 100,
      });

      expect(() => {
        proposeDeviceCommand({
          id: 'cmd-nonce-replay',
          propertyId: propId,
          nodeId: 'thermostat-nonce-test',
          deviceType: 'THERMOSTAT',
          commandAction: 'set_temp',
          targetValue: 22.5,
          monotonicNonce: 99, // Lower than 100!
        });
      }).toThrow(/Invalid nonce/);

      // 2. Emergency Halt Trigger
      triggerEmergencyHalt(propId, true);
      expect(isEmergencyHalted(propId)).toBe(true);

      const haltedProposal = proposeDeviceCommand({
        id: 'cmd-halted-test',
        propertyId: propId,
        nodeId: 'thermostat-halt-test',
        deviceType: 'THERMOSTAT',
        commandAction: 'set_temp',
        targetValue: 22.0,
        monotonicNonce: 200,
      });

      expect(haltedProposal.status).toBe('REJECTED');
      expect(haltedProposal.emergencyHalted).toBe(true);
    });
  });

  // =========================================================================
  // Part 8: Global Fleet Infrastructure Intelligence (Scenarios 56-60)
  // =========================================================================
  describe('Part 8: Global Fleet Infrastructure Intelligence & Orchestration', () => {
    it('Scenario 56: Normalized Fleet Benchmarking', () => {
      const b1 = computeFleetPropertyBenchmark({
        propertyId: 'prop-ny-01',
        propertyName: 'Grand Horizon Manhattan',
        reportingPeriod: '2026-Q3',
        occupiedRoomNights: 4200,
        totalElectricKwh: 105000,
        totalWaterLiters: 1260000,
        grossFloorAreaSqm: 18000,
        peakDemandKw: 480,
      });

      expect(b1.kwhPerOccupiedRoomNight).toBe(25.0); // 105000 / 4200
      expect(b1.waterLitersPerOccupiedRoomNight).toBe(300.0); // 1260000 / 4200
      expect(b1.peakKwPerSqm).toBeCloseTo(0.0267, 3);
      expect(b1.energyStarRatingEstimated).toBeGreaterThanOrEqual(80);
    });

    it('Scenario 57: Guest PII Elimination in Fleet Streams', () => {
      const b = computeFleetPropertyBenchmark({
        propertyId: 'prop-tokyo-02',
        propertyName: 'Tokyo Bay Resort',
        reportingPeriod: '2026-Q3',
        occupiedRoomNights: 3800,
        totalElectricKwh: 98000,
        totalWaterLiters: 1140000,
        grossFloorAreaSqm: 16500,
        peakDemandKw: 420,
      });

      expect(b.piiCleanVerified).toBe(true);
      // Ensure no guest fields exist on benchmark report
      expect((b as any).guestName).toBeUndefined();
      expect((b as any).guestEmail).toBeUndefined();
      expect((b as any).guestFolioId).toBeUndefined();
    });

    it('Scenario 58: Cross-Property Policy Distribution', () => {
      const pol = distributeFleetPolicy({
        id: 'pol-standard-eco',
        policyName: 'Global Summer Eco-Drift Policy',
        ecoCoolingSetpoint: 25.5,
        ecoHeatingSetpoint: 18.5,
        driftTolerance: 2.0,
        targetPropertyIds: ['prop-ny-01', 'prop-paris-02', 'prop-tokyo-02'],
      });

      expect(pol.status).toBe('DISTRIBUTED');
      expect(pol.targetPropertyIds.length).toBe(3);
      expect(listDistributedPolicies().length).toBe(1);
    });

    it('Scenario 59: Fleet Carbon Emission Tracking', () => {
      const carbon = calculateFleetCarbonEmissions({
        propertyId: 'prop-ny-01',
        electricKwh: 100000,
        gasTherms: 2500,
        occupiedRoomNights: 4000,
        regionalElectricFactorKgPerKwh: 0.385,
      });

      // Gas: 2500 * 5.3 = 13250 kg. Electric: 100000 * 0.385 = 38500 kg.
      // Total = 51750 kg = 51.75 metric tons.
      expect(carbon.scope1GasEmissionsKgCo2e).toBe(13250.0);
      expect(carbon.scope2ElectricEmissionsKgCo2e).toBe(38500.0);
      expect(carbon.totalEmissionsMetricTonsCo2e).toBe(51.75);
      expect(carbon.carbonIntensityPerOccupiedRoomNightKg).toBeCloseTo(12.94, 1);
    });

    it('Scenario 60: Enterprise Infrastructure Health Summary', () => {
      computeFleetPropertyBenchmark({
        propertyId: 'prop-ny-01',
        propertyName: 'Grand Horizon Manhattan',
        reportingPeriod: '2026-Q3',
        occupiedRoomNights: 4000,
        totalElectricKwh: 90000,
        totalWaterLiters: 1000000,
        grossFloorAreaSqm: 18000,
        peakDemandKw: 450,
      });

      computeFleetPropertyBenchmark({
        propertyId: 'prop-paris-02',
        propertyName: 'Palais Royal Paris',
        reportingPeriod: '2026-Q3',
        occupiedRoomNights: 3500,
        totalElectricKwh: 70000,
        totalWaterLiters: 850000,
        grossFloorAreaSqm: 15000,
        peakDemandKw: 320,
      });

      const portfolio = getFleetPortfolioBenchmarking();
      expect(portfolio.length).toBe(2);
      expect(portfolio.map(p => p.propertyId)).toEqual(expect.arrayContaining(['prop-ny-01', 'prop-paris-02']));
    });
  });
});
