// AI HOTEL OS — PHASE 10
// Typed Server Functions with Zod Validation for Edge Fleet & Smart Infrastructure

import { createServerFn } from '@tanstack/react-start';
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { z } from 'zod';
import {
  EdgeGatewayOS,
  BuildingManagementAdapter,
  SmartRoomControl,
  EnergySustainabilityAnalytics,
  EquipmentIntelligenceEngine,
  FleetOperationsAI,
  EdgeSecurityGuardian,
  GatewayRecord,
  EdgeDeviceRecord,
  TelemetryPacket,
  SignedActuationCommand
} from './edge-fleet';

export const getFleetOverviewFn = createServerFn({ method: 'GET' }).middleware([requireSupabaseAuth]).handler(async () => {
  const tenantId = 'tenant_grand_horizon';
  const overview = FleetOperationsAI.getFleetOverview(tenantId);
  const recommendations = FleetOperationsAI.generateFleetRecommendations(tenantId);
  const tickets = EquipmentIntelligenceEngine.getTickets();

  return {
    overview,
    recommendations,
    tickets
  };
});

export const getEdgeGatewayDetailsFn = createServerFn({ method: 'GET' }).middleware([requireSupabaseAuth]).handler(async () => {
  const gatewayId = 'gw_grand_horizon_01';
  const propertyId = 'prop_grand_horizon';

  const gateway: GatewayRecord | undefined = EdgeGatewayOS.getGateway(gatewayId);
  const devices: EdgeDeviceRecord[] = EdgeGatewayOS.getAllDevices(propertyId);
  const recentTelemetry: TelemetryPacket[] = EdgeGatewayOS.getRecentTelemetry(propertyId, 25);
  const activeStops = EdgeSecurityGuardian.getActiveStops();
  const bufferedCount = EdgeGatewayOS.getBufferedPacketCount(gatewayId);

  return {
    gateway,
    devices,
    recentTelemetry,
    activeStops,
    bufferedCount
  };
});

export const dispatchSignedDeviceCommandFn = createServerFn({ method: 'POST' })
  .middleware([requireSupabaseAuth])
  .validator(
    z.object({
      gatewayId: z.string().default('gw_grand_horizon_01'),
      deviceId: z.string(),
      propertyId: z.string().default('prop_grand_horizon'),
      tenantId: z.string().default('tenant_grand_horizon'),
      action: z.string(),
      parameters: z.record(z.string(), z.any()),
      nonce: z.number(),
      authorizedBy: z.string().min(1),
      signature: z.string().min(1),
      ttlMinutes: z.number().default(5)
    })
  )
  .handler(async ({ data }) => {
    // 1. Check emergency stop
    const stopCheck = EdgeSecurityGuardian.isActuationBlockedByEmergencyStop(data.propertyId, 'HVAC');
    if (stopCheck.isBlocked) {
      return { success: false, error: `EMERGENCY_STOP_ACTIVE: ${stopCheck.stopReason}` };
    }

    const now = Date.now();
    const command: SignedActuationCommand = {
      commandId: `cmd_act_${Date.now()}`,
      gatewayId: data.gatewayId,
      deviceId: data.deviceId,
      propertyId: data.propertyId,
      tenantId: data.tenantId,
      action: data.action,
      parameters: data.parameters,
      nonce: data.nonce,
      authorizedBy: data.authorizedBy,
      createdAt: new Date(now).toISOString(),
      expiresAt: new Date(now + data.ttlMinutes * 60000).toISOString(),
      signature: data.signature
    };

    return EdgeGatewayOS.executeSignedCommand(command);
  });

export const setGuestManualOverrideFn = createServerFn({ method: 'POST' })
  .middleware([requireSupabaseAuth])
  .validator(
    z.object({
      roomNumber: z.string(),
      requestedCelsius: z.number().min(16).max(32),
      durationHours: z.number().default(4)
    })
  )
  .handler(async ({ data }) => {
    return SmartRoomControl.setGuestManualOverride(data.roomNumber, data.requestedCelsius, data.durationHours);
  });

export const applyAutomatedComfortPolicyFn = createServerFn({ method: 'POST' })
  .middleware([requireSupabaseAuth])
  .validator(
    z.object({
      roomNumber: z.string(),
      occupancyStatus: z.enum(['OCCUPIED', 'VACANT', 'ARRIVAL_PENDING', 'MAINTENANCE_BLOCKED']),
      desiredSetpoint: z.number()
    })
  )
  .handler(async ({ data }) => {
    return SmartRoomControl.applyAutomatedComfortPolicy(
      data.roomNumber,
      data.occupancyStatus,
      data.desiredSetpoint
    );
  });

export const triggerHardwareEmergencyStopFn = createServerFn({ method: 'POST' })
  .middleware([requireSupabaseAuth])
  .validator(
    z.object({
      scope: z.enum(['GLOBAL', 'PROPERTY', 'EQUIPMENT_CATEGORY']),
      targetId: z.string(),
      reason: z.string(),
      activatedBy: z.string()
    })
  )
  .handler(async ({ data }) => {
    return EdgeSecurityGuardian.triggerHardwareEmergencyStop(
      data.scope,
      data.targetId,
      data.reason,
      data.activatedBy
    );
  });

export const releaseHardwareEmergencyStopFn = createServerFn({ method: 'POST' })
  .middleware([requireSupabaseAuth])
  .validator(
    z.object({
      stopId: z.string()
    })
  )
  .handler(async ({ data }) => {
    return {
      success: EdgeSecurityGuardian.releaseHardwareEmergencyStop(data.stopId)
    };
  });

export const generateSustainabilityReportFn = createServerFn({ method: 'POST' })
  .middleware([requireSupabaseAuth])
  .validator(
    z.object({
      propertyId: z.string().default('prop_grand_horizon'),
      tenantId: z.string().default('tenant_grand_horizon'),
      periodDays: z.number().default(30)
    })
  )
  .handler(async ({ data }) => {
    const end = new Date();
    const start = new Date(end.getTime() - data.periodDays * 86400000);

    return EnergySustainabilityAnalytics.generateSustainabilityReport(
      data.propertyId,
      data.tenantId,
      {
        startDate: start.toISOString().slice(0, 10),
        endDate: end.toISOString().slice(0, 10),
        days: data.periodDays
      },
      {
        electricityKwh: 48500,
        waterLiters: 920000,
        gasCubicMeters: 4200,
        occupiedRoomNights: 2650
      }
    );
  });

export const evaluateChillerPerformanceFn = createServerFn({ method: 'POST' })
  .middleware([requireSupabaseAuth])
  .validator(
    z.object({
      propertyId: z.string().default('prop_grand_horizon'),
      deviceId: z.string().default('dev_chiller_primary'),
      coolingTonnage: z.number(),
      electricalPowerKw: z.number()
    })
  )
  .handler(async ({ data }) => {
    return EquipmentIntelligenceEngine.evaluateChillerCop(
      data.propertyId,
      data.deviceId,
      data.coolingTonnage,
      data.electricalPowerKw
    );
  });

export const reconcileGatewayOfflineBufferFn = createServerFn({ method: 'POST' })
  .middleware([requireSupabaseAuth])
  .validator(
    z.object({
      gatewayId: z.string().default('gw_grand_horizon_01')
    })
  )
  .handler(async ({ data }) => {
    return EdgeGatewayOS.reconcileOfflineBuffer(data.gatewayId);
  });
