// AI HOTEL OS — PHASE 7 V2
// Central Service Exports & Global Reset Utility

export * from './hotel-implementation-crm.server';
export * from './migration-intelligence-studio.server';
export * from './ai-mapping-advisor.server';
export * from './reservation-integrity-engine.server';
export * from './financial-reconciliation-safety.server';
export * from './migration-dryrun-digitaltwin.server';
export * from './distribution-takeover-center.server';
export * from './ota-certification-factory.server';
export * from './launch-gatekeeper.server';
export * from './live-cutover-commander.server';
export * from './ai-implementation-supervisor.server';
export * from './customer-success-v2.server';

import { HotelImplementationCrmService } from './hotel-implementation-crm.server';
import { MigrationIntelligenceStudioService } from './migration-intelligence-studio.server';
import { AiMappingAdvisorService } from './ai-mapping-advisor.server';
import { ReservationIntegrityEngineService } from './reservation-integrity-engine.server';
import { FinancialReconciliationSafetyService } from './financial-reconciliation-safety.server';
import { MigrationDryrunDigitaltwinService } from './migration-dryrun-digitaltwin.server';
import { DistributionTakeoverCenterService } from './distribution-takeover-center.server';
import { OtaCertificationFactoryService } from './ota-certification-factory.server';
import { LaunchGatekeeperService } from './launch-gatekeeper.server';
import { LiveCutoverCommanderService } from './live-cutover-commander.server';
import { AiImplementationSupervisorService } from './ai-implementation-supervisor.server';
import { CustomerSuccessV2Service } from './customer-success-v2.server';

export function resetAllLaunchV2Services(): void {
  HotelImplementationCrmService.reset();
  MigrationIntelligenceStudioService.reset();
  AiMappingAdvisorService.reset();
  ReservationIntegrityEngineService.reset();
  FinancialReconciliationSafetyService.reset();
  MigrationDryrunDigitaltwinService.reset();
  DistributionTakeoverCenterService.reset();
  OtaCertificationFactoryService.reset();
  LaunchGatekeeperService.reset();
  LiveCutoverCommanderService.reset();
  AiImplementationSupervisorService.reset();
  CustomerSuccessV2Service.reset();
}
