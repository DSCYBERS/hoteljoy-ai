// AI HOTEL OS — PHASE 22
// Typed Server Functions with Zod Validation for Global Hotel Development Execution & Pre-Opening OS

import { createServerFn } from '@tanstack/react-start';
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { z } from 'zod';
import {
  projectGovernance,
  masterScheduleEngine,
  costAndContracts,
  designAndBim,
  fieldAndSafety,
  commissioningLaboratory,
  roomAndAssetHandover,
  hotelPreOpeningEngine,
  openingGovernanceEngine,
  developmentAiCouncil,
  setupSyntheticProjectHorizonDevelopment,
} from './development';

// Ensure synthetic pilot "Project Horizon — Hotel Development" is initialized
let isInitialized = false;
function ensureDevelopmentInitialized() {
  if (!isInitialized) {
    setupSyntheticProjectHorizonDevelopment();
    isInitialized = true;
  }
}
ensureDevelopmentInitialized();

/**
 * 1. Get Development Portfolio Overview
 */
export const getDevelopmentOverviewFn = createServerFn({ method: 'GET' })
  .middleware([requireSupabaseAuth])
  .validator((d: unknown) =>
    z
      .object({
        legalEntityId: z.string().optional(),
      })
      .parse(d)
  )
  .handler(async ({ data }) => {
    ensureDevelopmentInitialized();
    const projects = projectGovernance.listProjects(data.legalEntityId);
    const featuredProject = projectGovernance.getProject('proj_horizon_dev_01');
    const costSummary = costAndContracts.getCostSummary('proj_horizon_dev_01');
    const schedule = masterScheduleEngine.evaluateSchedule('proj_horizon_dev_01');
    const aiReview = developmentAiCouncil.getReview('proj_horizon_dev_01');
    const opening = openingGovernanceEngine.getAssessment('opening_horizon_001');

    return {
      activeProjectCount: projects.length,
      projects,
      featuredProject: {
        project: featuredProject,
        costSummary,
        schedule,
        aiReview,
        openingAssessment: opening,
      },
    };
  });

/**
 * 2. List Projects
 */
export const listDevelopmentProjectsFn = createServerFn({ method: 'GET' })
  .middleware([requireSupabaseAuth])
  .validator((d: unknown) =>
    z
      .object({
        legalEntityId: z.string().optional(),
      })
      .parse(d)
  )
  .handler(async ({ data }) => {
    ensureDevelopmentInitialized();
    return projectGovernance.listProjects(data.legalEntityId);
  });

/**
 * 3. Evaluate Master Schedule & Critical Path
 */
export const evaluateMasterScheduleFn = createServerFn({ method: 'POST' })
  .middleware([requireSupabaseAuth])
  .validator((d: unknown) =>
    z
      .object({
        projectId: z.string().min(1),
      })
      .parse(d)
  )
  .handler(async ({ data }) => {
    ensureDevelopmentInitialized();
    return masterScheduleEngine.evaluateSchedule(data.projectId);
  });

/**
 * 4. Get Project Cost Summary & EAC
 */
export const getProjectCostSummaryFn = createServerFn({ method: 'GET' })
  .middleware([requireSupabaseAuth])
  .validator((d: unknown) =>
    z
      .object({
        projectId: z.string().min(1),
      })
      .parse(d)
  )
  .handler(async ({ data }) => {
    ensureDevelopmentInitialized();
    return costAndContracts.getCostSummary(data.projectId);
  });

/**
 * 5. Submit Variation Order
 */
export const submitVariationOrderFn = createServerFn({ method: 'POST' })
  .middleware([requireSupabaseAuth])
  .validator((d: unknown) =>
    z
      .object({
        projectId: z.string().min(1),
        contractId: z.string().min(1),
        variationCode: z.string().min(1),
        title: z.string().min(1),
        scopeDelta: z.string().min(1),
        costDeltaUsd: z.number(),
        scheduleImpactDays: z.number().int().nonnegative().optional(),
      })
      .parse(d)
  )
  .handler(async ({ data }) => {
    ensureDevelopmentInitialized();
    return costAndContracts.submitVariation(data);
  });

/**
 * 6. Issue Payment Certificate
 */
export const issuePaymentCertificateFn = createServerFn({ method: 'POST' })
  .middleware([requireSupabaseAuth])
  .validator((d: unknown) =>
    z
      .object({
        projectId: z.string().min(1),
        contractId: z.string().min(1),
        certificateNumber: z.string().min(1),
        periodEndDate: z.string().min(1),
        applicationAmountUsd: z.number().positive(),
        certifiedAmountUsd: z.number().positive(),
        certifiedBy: z.string().min(1),
      })
      .parse(d)
  )
  .handler(async ({ data }) => {
    ensureDevelopmentInitialized();
    return costAndContracts.issuePaymentCertificate(data);
  });

/**
 * 7. Publish Design Drawing Revision
 */
export const publishDesignRevisionFn = createServerFn({ method: 'POST' })
  .middleware([requireSupabaseAuth])
  .validator((d: unknown) =>
    z
      .object({
        projectId: z.string().min(1),
        drawingNumber: z.string().min(1),
        title: z.string().min(1),
        discipline: z.enum([
          'ARCHITECTURAL',
          'STRUCTURAL',
          'MEP_MECHANICAL',
          'MEP_ELECTRICAL',
          'FIRE_PROTECTION',
          'INTERIOR_DESIGN',
        ]),
        revision: z.string().min(1),
        fileContent: z.string().min(1),
      })
      .parse(d)
  )
  .handler(async ({ data }) => {
    ensureDevelopmentInitialized();
    return designAndBim.publishRevision(data);
  });

/**
 * 8. Execute Commissioning Test
 */
export const executeCommissioningTestFn = createServerFn({ method: 'POST' })
  .middleware([requireSupabaseAuth])
  .validator((d: unknown) =>
    z
      .object({
        projectId: z.string().min(1),
        systemCode: z.string().min(1),
        testName: z.string().min(1),
        procedureVersion: z.string().min(1),
        measuredValues: z.record(z.string(), z.union([z.number(), z.string()])),
        acceptanceThresholds: z.record(
          z.string(),
          z.object({
            min: z.number().optional(),
            max: z.number().optional(),
            expected: z.string().optional(),
          })
        ),
        witnessName: z.string().min(1),
        witnessRole: z.string().min(1),
        isAiCertified: z.boolean().default(false),
      })
      .parse(d)
  )
  .handler(async ({ data }) => {
    ensureDevelopmentInitialized();
    return commissioningLaboratory.executeTest(data);
  });

/**
 * 9. Evaluate 12 Hotel Opening Readiness Gates
 */
export const evaluateHotelOpeningGatesFn = createServerFn({ method: 'POST' })
  .middleware([requireSupabaseAuth])
  .validator((d: unknown) =>
    z
      .object({
        openingPlanId: z.string().min(1),
        projectId: z.string().min(1),
        propertyId: z.string().min(1),
        environment: z.enum(['SYNTHETIC_SANDBOX', 'AUTHORIZED_PRODUCTION']),
        requestedRoomIds: z.array(z.string()),
        requestedCapabilities: z.array(z.string()),
        evidence: z.object({
          hasValidOccupancyCertificate: z.boolean(),
          occupancyCertRef: z.string().optional(),
          hasLifeSafetyApproval: z.boolean(),
          lifeSafetyRef: z.string().optional(),
          isCommissioningComplete: z.boolean(),
          areRoomsPhysicallyAccepted: z.boolean(),
          unacceptedRoomCount: z.number().int().nonnegative(),
          isStaffTrained: z.boolean(),
          isPmsConfigured: z.boolean(),
          isOtaCredentialsVerified: z.boolean(),
          isPaymentGatewayLive: z.boolean(),
          isFnBHealthPermitValid: z.boolean(),
          isNetworkVlanSegregated: z.boolean(),
          isPhase15AssurancePassed: z.boolean(),
          executiveSignoffCount: z.number().int().nonnegative(),
        }),
      })
      .parse(d)
  )
  .handler(async ({ data }) => {
    ensureDevelopmentInitialized();
    return openingGovernanceEngine.evaluateOpeningGates(data);
  });
