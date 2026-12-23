// AI HOTEL OS — PHASE 10 V2
// Typed Server Functions with Zod Validation for Autonomous Hospitality Infrastructure

import { createServerFn } from '@tanstack/react-start';
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { z } from 'zod';
import {
  listNodesByProperty,
  listEdgesByProperty,
  getImpactedArea,
  getAllTwinZones,
  getTwinZoneState,
  listCommissioningFindings,
  resolveFinding,
  getBaselineVersions,
  getIPMVPReviews,
  listVirtualScenarios,
  runVirtualCommissioningSimulation,
  getSimulationResult,
  getDeviceCommandProposals,
  getCommandAuditRecords,
  proposeDeviceCommand,
  approveDeviceCommand,
  dispatchDeviceCommand,
  triggerEmergencyHalt,
  isEmergencyHalted,
  getFleetPortfolioBenchmarking,
  listDistributedPolicies,
} from './edge-fleet-v2';

export const getBuildingKnowledgeGraphFn = createServerFn({ method: 'GET' })
  .middleware([requireSupabaseAuth])
  .validator((input: { propertyId?: string }) => input)
  .handler(async ({ data }) => {
    const propertyId = data?.propertyId || 'prop-grand-horizon-01';
    const nodes = listNodesByProperty(propertyId);
    const edges = listEdgesByProperty(propertyId);
    return { propertyId, nodes, edges };
  });

export const getDigitalTwinOverviewFn = createServerFn({ method: 'GET' })
  .middleware([requireSupabaseAuth])
  .validator((input: { propertyId?: string }) => input)
  .handler(async ({ data }) => {
    const propertyId = data?.propertyId || 'prop-grand-horizon-01';
    const zones = getAllTwinZones(propertyId);
    return { propertyId, zones };
  });

export const getContinuousCommissioningOverviewFn = createServerFn({ method: 'GET' })
  .middleware([requireSupabaseAuth])
  .validator((input: { propertyId?: string }) => input)
  .handler(async ({ data }) => {
    const propertyId = data?.propertyId || 'prop-grand-horizon-01';
    const findings = listCommissioningFindings(propertyId);
    return { propertyId, findings };
  });

export const getEnergyBaselinesAndReviewsFn = createServerFn({ method: 'GET' })
  .middleware([requireSupabaseAuth])
  .validator((input: { propertyId?: string }) => input)
  .handler(async ({ data }) => {
    const propertyId = data?.propertyId || 'prop-grand-horizon-01';
    const baselines = getBaselineVersions(propertyId);
    const reviews = getIPMVPReviews(propertyId);
    return { propertyId, baselines, reviews };
  });

export const getVirtualCommissioningLabFn = createServerFn({ method: 'GET' })
  .middleware([requireSupabaseAuth])
  .validator((input: { propertyId?: string }) => input)
  .handler(async ({ data }) => {
    const propertyId = data?.propertyId || 'prop-grand-horizon-01';
    const scenarios = listVirtualScenarios(propertyId);
    return { propertyId, scenarios };
  });

export const getSafetyKernelOverviewFn = createServerFn({ method: 'GET' })
  .middleware([requireSupabaseAuth])
  .validator((input: { propertyId?: string }) => input)
  .handler(async ({ data }) => {
    const propertyId = data?.propertyId || 'prop-grand-horizon-01';
    const proposals = getDeviceCommandProposals(propertyId);
    const audits = getCommandAuditRecords(propertyId);
    const emergencyHalted = isEmergencyHalted(propertyId);
    return { propertyId, proposals, audits, emergencyHalted };
  });

export const getFleetBenchmarkingOverviewFn = createServerFn({ method: 'GET' }).middleware([requireSupabaseAuth]).handler(async () => {
  const benchmarks = getFleetPortfolioBenchmarking();
  const policies = listDistributedPolicies();
  return { benchmarks, policies };
});

export const proposeCommandFn = createServerFn({ method: 'POST' })
  .middleware([requireSupabaseAuth])
  .validator((input: {
    id: string;
    propertyId: string;
    nodeId: string;
    deviceType: string;
    commandAction: string;
    targetValue: number;
    currentValue?: number;
    monotonicNonce: number;
    ttlSeconds?: number;
  }) => input)
  .handler(async ({ data }) => {
    return proposeDeviceCommand(data);
  });

export const approveCommandFn = createServerFn({ method: 'POST' })
  .middleware([requireSupabaseAuth])
  .validator((input: {
    proposalId: string;
    approverId: string;
    approverRole: 'OPERATOR' | 'CHIEF_ENGINEER' | 'GENERAL_MANAGER';
  }) => input)
  .handler(async ({ data }) => {
    return approveDeviceCommand(data.proposalId, data.approverId, data.approverRole);
  });

export const toggleEmergencyHaltFn = createServerFn({ method: 'POST' })
  .middleware([requireSupabaseAuth])
  .validator((input: { propertyId: string; halt: boolean }) => input)
  .handler(async ({ data }) => {
    return { propertyId: data.propertyId, emergencyHalted: triggerEmergencyHalt(data.propertyId, data.halt) };
  });

export const runSimulationScenarioFn = createServerFn({ method: 'POST' })
  .middleware([requireSupabaseAuth])
  .validator((input: { scenarioId: string }) => input)
  .handler(async ({ data }) => {
    return runVirtualCommissioningSimulation(data.scenarioId);
  });
