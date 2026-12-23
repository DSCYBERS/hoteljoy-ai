/**
 * Phase 10 — Unified Edge Fleet Services Exports & Reset Utility
 */

export * from './edge-gateway-os.server';
export * from './building-management-adapter.server';
export * from './smart-room-control.server';
export * from './energy-sustainability-analytics.server';
export * from './equipment-intelligence-engine.server';
export * from './fleet-operations-ai.server';
export * from './edge-security-guardian.server';

import { EdgeGatewayOS } from './edge-gateway-os.server';
import { BuildingManagementAdapter } from './building-management-adapter.server';
import { SmartRoomControl } from './smart-room-control.server';
import { EnergySustainabilityAnalytics } from './energy-sustainability-analytics.server';
import { EquipmentIntelligenceEngine } from './equipment-intelligence-engine.server';
import { FleetOperationsAI } from './fleet-operations-ai.server';
import { EdgeSecurityGuardian } from './edge-security-guardian.server';

export function resetAllEdgeFleetServices(): void {
  EdgeGatewayOS.reset();
  SmartRoomControl.reset();
  EnergySustainabilityAnalytics.reset();
  EquipmentIntelligenceEngine.reset();
  FleetOperationsAI.reset();
  EdgeSecurityGuardian.reset();
}
