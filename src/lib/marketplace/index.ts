// AI HOTEL OS — PHASE 8
// Central Service Exports & Global Reset Utility for Marketplace & International Platform

export * from './developer-platform.server';
export * from './app-marketplace.server';
export * from './oauth-server.server';
export * from './api-gateway.server';
export * from './webhook-platform.server';
export * from './connector-sdk.server';
export * from './hardware-hub.server';
export * from './international-commerce.server';
export * from './regional-governance.server';
export * from './ai-agent-marketplace.server';
export * from './partner-certification.server';
export * from './marketplace-billing.server';
export * from './global-control-tower.server';

import { DeveloperPlatformService } from './developer-platform.server';
import { AppMarketplaceService } from './app-marketplace.server';
import { OAuthServerService } from './oauth-server.server';
import { ApiGatewayService } from './api-gateway.server';
import { WebhookPlatformService } from './webhook-platform.server';
import { ConnectorSdkService } from './connector-sdk.server';
import { HardwareHubService } from './hardware-hub.server';
import { InternationalCommerceService } from './international-commerce.server';
import { RegionalGovernanceService } from './regional-governance.server';
import { AiAgentMarketplaceService } from './ai-agent-marketplace.server';
import { PartnerCertificationService } from './partner-certification.server';
import { MarketplaceBillingService } from './marketplace-billing.server';
import { GlobalControlTowerService } from './global-control-tower.server';

export function resetAllMarketplaceServices(): void {
  DeveloperPlatformService.reset();
  AppMarketplaceService.reset();
  OAuthServerService.reset();
  ApiGatewayService.reset();
  WebhookPlatformService.reset();
  ConnectorSdkService.reset();
  HardwareHubService.reset();
  InternationalCommerceService.reset();
  RegionalGovernanceService.reset();
  AiAgentMarketplaceService.reset();
  PartnerCertificationService.reset();
  MarketplaceBillingService.reset();
  GlobalControlTowerService.reset();
}
