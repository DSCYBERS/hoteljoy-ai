// AI HOTEL OS — PHASE 9
// Typed Server Functions with Zod Validation for Cognitive Hotel Intelligence & Digital Twin

import { createServerFn } from '@tanstack/react-start';
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { z } from 'zod';
import {
  digitalTwinStore,
  simulationEngine,
  forecastingOptimizer,
  multiAgentOrchestrator,
  autonomyPolicyEngine,
  humanApprovalCenter,
  modelEvaluationObservability,
  SimulationScenarioType,
  RolloutMode
} from './intelligence';

function seedDemoIntelligenceData() {
  const propertyId = 'prop_horizon_bay';
  const tenantId = 'tenant_grand_horizon';

  const twin = digitalTwinStore.getSnapshot(propertyId);
  if (twin.rooms.size === 0) {
    // 1. Seed 80-room topology
    digitalTwinStore.seedPropertyTopology(propertyId, tenantId, 80);

    // 2. Seed predictive maintenance alert
    forecastingOptimizer.analyzePredictiveMaintenance({
      propertyId,
      assetRecords: [
        {
          assetId: 'ast_hvac_304',
          equipmentName: 'Daikin Multi-Split PTAC Compressor',
          roomNumber: '304',
          failureCategory: 'HVAC_COOLING',
          incidentCount90Days: 4
        }
      ]
    });

    // 3. Seed pending proposal for supervisor review
    humanApprovalCenter.createProposal({
      propertyId,
      tenantId,
      agentName: 'HousekeepingPlanner',
      actionType: 'housekeeping.rebalance_shift',
      targetEntityType: 'HOUSEKEEPING_TASK',
      targetEntityId: 'batch_floor_3',
      beforeState: { assignedStaff: 'Maria Sanchez', roomCount: 16 },
      proposedState: { assignedStaff: ['Maria Sanchez', 'Elena Rostova'], roomCount: [8, 8] },
      expectedBenefit: 'Eliminates 90-minute turnaround delay for Floor 3 Suite arrivals.',
      riskScore: 22,
      autonomyTier: 4,
      resourceVersion: 'v1.0',
      expiresAt: new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString()
    });

    // 4. Seed initial simulation run
    simulationEngine.runSimulation({
      propertyId,
      scenarioType: 'DELAYED_CHECKOUT',
      parameters: { delayedCheckoutsCount: 14, delayedCheckoutHours: 2 }
    });

    // 5. Seed shadow mode decision
    modelEvaluationObservability.logShadowDecision({
      propertyId,
      agentName: 'HousekeepingPlanner',
      suggestedAction: 'Assign Room 204 to Elena Rostova',
      humanActualAction: 'Assign Room 204 to Elena Rostova',
      agreement: true
    });
  }
}

export const getIntelligenceOverview = createServerFn({ method: 'GET' }).middleware([requireSupabaseAuth]).handler(async () => {
  seedDemoIntelligenceData();
  const propertyId = 'prop_horizon_bay';
  const tenantId = 'tenant_grand_horizon';

  const twin = digitalTwinStore.getSnapshot(propertyId);
  const roomsList = Array.from(twin.rooms.values()).slice(0, 40); // first 40 rooms for UI grid
  const staffList = Array.from(twin.staff.values());
  const policy = autonomyPolicyEngine.getOrCreatePolicy(propertyId, tenantId);
  const proposals = humanApprovalCenter.listProposals(propertyId);
  const simulations = simulationEngine.getSimulationHistory(propertyId);
  const shadowLogs = modelEvaluationObservability.getShadowLogs(propertyId);
  const drift = modelEvaluationObservability.checkOperationalDrift();
  const accuracy = modelEvaluationObservability.computeForecastAccuracy([32, 28, 45, 30], [30, 29, 42, 31]);

  return {
    propertyId,
    tenantId,
    businessDate: twin.businessDate,
    freshnessStatus: twin.freshnessStatus,
    eventLagSeconds: twin.eventLagSeconds,
    summary: {
      totalRooms: twin.rooms.size,
      occupiedRooms: Array.from(twin.rooms.values()).filter(r => r.isOccupied).length,
      cleanRooms: Array.from(twin.rooms.values()).filter(r => r.state === 'CLEAN' || r.state === 'INSPECTED').length,
      dirtyRooms: Array.from(twin.rooms.values()).filter(r => r.state === 'DIRTY').length,
      blockedRooms: Array.from(twin.rooms.values()).filter(r => r.state === 'MAINTENANCE_BLOCKED').length,
      arrivalsToday: twin.arrivalsToday,
      departuresToday: twin.departuresToday,
      inHouseStays: twin.inHouseStays,
      pendingRequests: twin.pendingGuestRequests,
      kitchenOrdersPending: twin.kitchenOrdersPending
    },
    rooms: roomsList,
    staff: staffList,
    policy,
    proposals,
    recentSimulation: simulations[simulations.length - 1],
    shadowLogs,
    drift,
    accuracy
  };
});

export const runWhatIfSimulationFn = createServerFn({ method: 'POST' })
  .middleware([requireSupabaseAuth])
  .validator(
    z.object({
      propertyId: z.string(),
      scenarioType: z.enum([
        'HIGH_OCCUPANCY',
        'DELAYED_CHECKOUT',
        'HOUSEKEEPING_STAFF_SHORTAGE',
        'MAINTENANCE_ROOM_OUTAGE',
        'RESTAURANT_DEMAND_SPIKE',
        'LATE_GROUP_ARRIVAL',
        'BOOKING_CANCELLATION_SPIKE',
        'RESOURCE_ALLOCATION_CHANGE'
      ]),
      parameters: z.object({
        additionalArrivalsCount: z.number().optional(),
        delayedCheckoutsCount: z.number().optional(),
        cleanerCountDelta: z.number().optional(),
        blockedRoomNumbers: z.array(z.string()).optional()
      })
    })
  )
  .handler(async ({ data }) => {
    const sim = simulationEngine.runSimulation({
      propertyId: data.propertyId,
      scenarioType: data.scenarioType as SimulationScenarioType,
      parameters: data.parameters
    });
    return { simulation: sim };
  });

export const reviewProposalFn = createServerFn({ method: 'POST' })
  .middleware([requireSupabaseAuth])
  .validator(
    z.object({
      proposalId: z.string(),
      decision: z.enum(['APPROVE', 'REJECT']),
      reviewerUserId: z.string(),
      reason: z.string().optional()
    })
  )
  .handler(async ({ data }) => {
    const reviewed = humanApprovalCenter.reviewProposal({
      proposalId: data.proposalId,
      reviewerUserId: data.reviewerUserId,
      reviewerRole: 'MANAGER',
      decision: data.decision,
      reason: data.reason
    });
    return { proposal: reviewed };
  });

export const executeApprovedProposalFn = createServerFn({ method: 'POST' })
  .middleware([requireSupabaseAuth])
  .validator(
    z.object({
      proposalId: z.string(),
      currentLiveResourceVersion: z.string()
    })
  )
  .handler(async ({ data }) => {
    const result = humanApprovalCenter.executeApprovedProposal({
      proposalId: data.proposalId,
      currentLiveResourceVersion: data.currentLiveResourceVersion
    });
    return { result };
  });

export const setAutonomyModeFn = createServerFn({ method: 'POST' })
  .middleware([requireSupabaseAuth])
  .validator(
    z.object({
      propertyId: z.string(),
      mode: z.enum([
        'DISABLED',
        'READ_ONLY',
        'SIMULATION',
        'SHADOW',
        'APPROVAL_REQUIRED',
        'POLICY_AUTOMATED'
      ])
    })
  )
  .handler(async ({ data }) => {
    const policy = autonomyPolicyEngine.setRolloutMode(data.propertyId, data.mode as RolloutMode);
    return { policy };
  });

export const emergencyStopControlFn = createServerFn({ method: 'POST' })
  .middleware([requireSupabaseAuth])
  .validator(
    z.object({
      action: z.enum(['HALT', 'RESUME']),
      propertyId: z.string().optional(),
      reason: z.string(),
      operatorId: z.string()
    })
  )
  .handler(async ({ data }) => {
    if (data.action === 'HALT') {
      autonomyPolicyEngine.triggerEmergencyStop({
        propertyId: data.propertyId,
        reason: data.reason,
        operatorId: data.operatorId
      });
    } else {
      autonomyPolicyEngine.resumeOperations({
        propertyId: data.propertyId,
        operatorId: data.operatorId
      });
    }
    return { emergencyStopActive: autonomyPolicyEngine.isEmergencyStopActive(data.propertyId) };
  });

export const rebuildDigitalTwinFn = createServerFn({ method: 'POST' })
  .middleware([requireSupabaseAuth])
  .validator(
    z.object({
      propertyId: z.string()
    })
  )
  .handler(async ({ data }) => {
    const twin = digitalTwinStore.rebuildFromCanonical(data.propertyId);
    return { freshnessStatus: twin.freshnessStatus, lastReconciledAt: twin.lastReconciledAt };
  });
