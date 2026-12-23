// AI HOTEL OS — PHASE 9 V2
// Typed Server Functions with Zod Validation for Enterprise Cognitive Hotel Intelligence V2

import { createServerFn } from '@tanstack/react-start';
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { z } from 'zod';
import {
  DigitalTwinV2,
  SimulationLabV2,
  ConstraintOptimizerV2,
  RiskRadarV2,
  AgentCoordinatorV2,
  AutonomyControlPlaneV2,
  HumanApprovalV2,
  PortfolioIntelligenceV2,
  WorkerV2,
  HousekeepingTaskV2,
  EmergencyStopScopeV2,
  PhysicalRoomV2,
  RiskSignalV2,
  ActionProposalV2,
  PropertyAutonomyPolicyV2,
  EmergencyStopRecordV2,
  AgentDescriptorV2,
  ModelRegistryEntryV2
} from './intelligence-v2';

export const getIntelligenceV2OverviewFn = createServerFn({ method: 'GET' }).middleware([requireSupabaseAuth]).handler(async () => {
  const propertyId = 'prop_grand_horizon';
  const tenantId = 'tenant_grand_horizon';

  const twin = DigitalTwinV2.getOrCreateTwin(propertyId, tenantId);
  const roomsList: PhysicalRoomV2[] = Array.from(twin.rooms.values());
  const signals: RiskSignalV2[] = RiskRadarV2.getActiveSignals(propertyId);
  const proposals: ActionProposalV2[] = HumanApprovalV2.getProposalsForProperty(propertyId);
  const policy: PropertyAutonomyPolicyV2 = AutonomyControlPlaneV2.getPolicy(propertyId);
  const activeStops: EmergencyStopRecordV2[] = AutonomyControlPlaneV2.getActiveEmergencyStops();
  const agents: AgentDescriptorV2[] = AgentCoordinatorV2.getAllAgents();
  const portfolioKpis = PortfolioIntelligenceV2.getPortfolioKpis(tenantId);
  const models: ModelRegistryEntryV2[] = PortfolioIntelligenceV2.getAllModels();

  return {
    propertyId,
    tenantId,
    businessDate: twin.businessDate,
    freshness: {
      status: twin.freshnessStatus,
      eventLagSeconds: twin.eventLagSeconds,
      lastReconciledAt: twin.lastReconciledAt
    },
    counts: {
      totalRooms: roomsList.length,
      cleanRooms: roomsList.filter(r => r.state === 'CLEAN' || r.state === 'INSPECTED').length,
      dirtyRooms: roomsList.filter(r => r.state === 'DIRTY').length,
      maintenanceBlockedRooms: roomsList.filter(r => r.state === 'MAINTENANCE_BLOCKED' || r.state === 'OUT_OF_ORDER').length,
      occupiedRooms: roomsList.filter(r => r.isOccupied).length,
      arrivalsCount: twin.arrivalsCount,
      departuresCount: twin.departuresCount,
      openMaintenanceTickets: twin.openMaintenanceTickets
    },
    roomsSummary: roomsList.slice(0, 30),
    activeSignals: signals,
    proposals,
    policy,
    activeStops,
    agents,
    portfolioKpis,
    models
  };
});

export const runSimulationLabV2Fn = createServerFn({ method: 'POST' })
  .middleware([requireSupabaseAuth])
  .validator(
    z.object({
      propertyId: z.string().default('prop_grand_horizon'),
      tenantId: z.string().default('tenant_grand_horizon'),
      branchId: z.enum(['BASELINE', 'BRANCH_A', 'BRANCH_B', 'BRANCH_C']),
      scenarioConfig: z.object({
        scenarioId: z.string(),
        name: z.string(),
        description: z.string(),
        propertyId: z.string(),
        tenantId: z.string(),
        seed: z.number().optional(),
        durationDays: z.number().default(7),
        startDate: z.string().default('2026-11-20'),
        pricingMultiplier: z.number().optional(),
        frontDeskStaffDelta: z.number().optional(),
        housekeepingPaceMultiplier: z.number().optional(),
        weatherEvent: z.enum(['SUNNY', 'HEAVY_RAIN', 'HEATWAVE', 'SNOW_STORM']).optional(),
        localEventSurgePct: z.number().optional(),
        competitorPriceDeltaPct: z.number().optional()
      }),
      historicalDataDaysAvailable: z.number().default(90)
    })
  )
  .handler(async ({ data }) => {
    return SimulationLabV2.runSimulation(
      data.branchId,
      data.scenarioConfig,
      data.historicalDataDaysAvailable
    );
  });

export const compareSimulationBranchesV2Fn = createServerFn({ method: 'POST' })
  .middleware([requireSupabaseAuth])
  .validator(
    z.object({
      propertyId: z.string().default('prop_grand_horizon'),
      tenantId: z.string().default('tenant_grand_horizon'),
      durationDays: z.number().default(7)
    })
  )
  .handler(async ({ data }) => {
    const baseline = SimulationLabV2.runSimulation('BASELINE', {
      scenarioId: 'sim_baseline',
      name: 'Status Quo Baseline',
      description: 'Current standard operating pricing and staffing',
      propertyId: data.propertyId,
      tenantId: data.tenantId,
      durationDays: data.durationDays,
      startDate: '2026-11-20'
    });

    const branchA = SimulationLabV2.runSimulation('BRANCH_A', {
      scenarioId: 'sim_branch_a_dynamic_yield',
      name: 'Dynamic High-Yield Surge',
      description: '+15% ADR surge with additional front-desk attendant',
      propertyId: data.propertyId,
      tenantId: data.tenantId,
      durationDays: data.durationDays,
      startDate: '2026-11-20',
      pricingMultiplier: 1.15,
      frontDeskStaffDelta: 1
    });

    const branchB = SimulationLabV2.runSimulation('BRANCH_B', {
      scenarioId: 'sim_branch_b_lean_ops',
      name: 'Lean Cost Preservation',
      description: 'Standard pricing with accelerated housekeeping pacing',
      propertyId: data.propertyId,
      tenantId: data.tenantId,
      durationDays: data.durationDays,
      startDate: '2026-11-20',
      pricingMultiplier: 1.0,
      housekeepingPaceMultiplier: 1.2
    });

    const branchC = SimulationLabV2.runSimulation('BRANCH_C', {
      scenarioId: 'sim_branch_c_volume_drive',
      name: 'Occupancy Volume Drive',
      description: '-10% rate discount with storm protocol mitigation',
      propertyId: data.propertyId,
      tenantId: data.tenantId,
      durationDays: data.durationDays,
      startDate: '2026-11-20',
      pricingMultiplier: 0.9,
      weatherEvent: 'HEAVY_RAIN'
    });

    return SimulationLabV2.compareScenarios(baseline, [branchA, branchB, branchC]);
  });

export const runConstraintOptimizationV2Fn = createServerFn({ method: 'POST' })
  .middleware([requireSupabaseAuth])
  .validator(
    z.object({
      propertyId: z.string().default('prop_grand_horizon'),
      scheduleDate: z.string().default('2026-11-20'),
      simulateTimeout: z.boolean().optional()
    })
  )
  .handler(async ({ data }) => {
    const workers: WorkerV2[] = [
      {
        workerId: 'w_01',
        name: 'Maria Santos',
        role: 'HOUSEKEEPER',
        skills: ['VIP_CERTIFIED', 'DEEP_CLEAN_CERTIFIED'],
        maxShiftMinutes: 480,
        shiftStartMinutes: 480,
        shiftEndMinutes: 960,
        assignedFloor: 1
      },
      {
        workerId: 'w_02',
        name: 'Elena Rostova',
        role: 'HOUSEKEEPER',
        skills: ['STANDARD_CLEAN'],
        maxShiftMinutes: 480,
        shiftStartMinutes: 480,
        shiftEndMinutes: 960,
        assignedFloor: 2
      },
      {
        workerId: 'w_03',
        name: 'Kenji Sato',
        role: 'HOUSEKEEPER',
        skills: ['STANDARD_CLEAN', 'VIP_CERTIFIED'],
        maxShiftMinutes: 480,
        shiftStartMinutes: 510,
        shiftEndMinutes: 990,
        assignedFloor: 3
      }
    ];

    const tasks: HousekeepingTaskV2[] = [
      {
        taskId: 'tsk_101',
        roomNumber: '101',
        floor: 1,
        roomType: 'Deluxe King',
        priority: 'VIP_ARRIVAL',
        estimatedMinutes: 35,
        requiredSkills: ['VIP_CERTIFIED'],
        deadlineMinutes: 720,
        roomState: 'DIRTY'
      },
      {
        taskId: 'tsk_102',
        roomNumber: '102',
        floor: 1,
        roomType: 'Superior Double',
        priority: 'STANDARD_STAYOVER',
        estimatedMinutes: 25,
        roomState: 'DIRTY'
      },
      {
        taskId: 'tsk_201',
        roomNumber: '201',
        floor: 2,
        roomType: 'Executive Suite',
        priority: 'EARLY_CHECKIN',
        estimatedMinutes: 40,
        deadlineMinutes: 780,
        roomState: 'DIRTY'
      },
      {
        taskId: 'tsk_304',
        roomNumber: '304',
        floor: 3,
        roomType: 'Ocean Villa',
        priority: 'DEEP_CLEAN',
        estimatedMinutes: 60,
        roomState: 'MAINTENANCE_BLOCKED'
      }
    ];

    return ConstraintOptimizerV2.optimizeHousekeepingSchedule(
      data.propertyId,
      data.scheduleDate,
      workers,
      tasks,
      { simulateTimeout: data.simulateTimeout }
    );
  });

export const approveActionProposalV2Fn = createServerFn({ method: 'POST' })
  .middleware([requireSupabaseAuth])
  .validator(
    z.object({
      proposalId: z.string(),
      reviewerUserId: z.string().min(1, 'Reviewer identity is required')
    })
  )
  .handler(async ({ data }) => {
    return HumanApprovalV2.approveProposal(data.proposalId, data.reviewerUserId);
  });

export const rejectActionProposalV2Fn = createServerFn({ method: 'POST' })
  .middleware([requireSupabaseAuth])
  .validator(
    z.object({
      proposalId: z.string(),
      reviewerUserId: z.string().min(1),
      reason: z.string().min(1)
    })
  )
  .handler(async ({ data }) => {
    return HumanApprovalV2.rejectProposal(data.proposalId, data.reviewerUserId, data.reason);
  });

export const executeActionProposalV2Fn = createServerFn({ method: 'POST' })
  .middleware([requireSupabaseAuth])
  .validator(
    z.object({
      proposalId: z.string(),
      idempotencyKey: z.string(),
      executorUserId: z.string().min(1)
    })
  )
  .handler(async ({ data }) => {
    return HumanApprovalV2.executeProposal(data.proposalId, data.idempotencyKey, data.executorUserId);
  });

export const triggerEmergencyStopV2Fn = createServerFn({ method: 'POST' })
  .middleware([requireSupabaseAuth])
  .validator(
    z.object({
      scope: z.enum(['GLOBAL', 'ORGANIZATION', 'PROPERTY', 'AGENT', 'TOOL_CATEGORY']),
      targetId: z.string().min(1),
      reason: z.string().min(1),
      activatedBy: z.string().min(1)
    })
  )
  .handler(async ({ data }) => {
    return AutonomyControlPlaneV2.triggerEmergencyStop(
      data.scope as EmergencyStopScopeV2,
      data.targetId,
      data.reason,
      data.activatedBy
    );
  });

export const releaseEmergencyStopV2Fn = createServerFn({ method: 'POST' })
  .middleware([requireSupabaseAuth])
  .validator(
    z.object({
      stopId: z.string(),
      deactivatedBy: z.string().min(1)
    })
  )
  .handler(async ({ data }) => {
    return {
      success: AutonomyControlPlaneV2.releaseEmergencyStop(data.stopId, data.deactivatedBy)
    };
  });

export const updateAutonomyPolicyV2Fn = createServerFn({ method: 'POST' })
  .middleware([requireSupabaseAuth])
  .validator(
    z.object({
      propertyId: z.string(),
      tenantId: z.string(),
      autonomyLevel: z.union([z.literal(0), z.literal(1), z.literal(2), z.literal(3), z.literal(4)]),
      shadowModeEnabled: z.boolean(),
      maxAutoExecuteSpendUsd: z.number(),
      requireTwoPersonRuleForHighRisk: z.boolean(),
      updatedBy: z.string()
    })
  )
  .handler(async ({ data }) => {
    AutonomyControlPlaneV2.updatePolicy({
      ...data,
      updatedAt: new Date().toISOString()
    });
    return { success: true };
  });

export const queryDecisionMemoryV2Fn = createServerFn({ method: 'POST' })
  .middleware([requireSupabaseAuth])
  .validator(
    z.object({
      query: z.string(),
      propertyId: z.string().optional()
    })
  )
  .handler(async ({ data }) => {
    return RiskRadarV2.findSimilarDecisions(data.query, data.propertyId);
  });

export const rollbackModelV2Fn = createServerFn({ method: 'POST' })
  .middleware([requireSupabaseAuth])
  .validator(
    z.object({
      modelId: z.string()
    })
  )
  .handler(async ({ data }) => {
    return PortfolioIntelligenceV2.rollbackModel(data.modelId);
  });
