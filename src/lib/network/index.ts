import { networkOrganizationGraph } from './network-organization-graph.server';
import { networkTrustGateway } from './network-trust-gateway.server';
import { federatedAnalyticsEngine } from './federated-analytics-engine.server';
import { networkDigitalTwin } from './network-digital-twin.server';
import { groupAICouncil } from './group-ai-council.server';
import { portfolioOptimizationEngine } from './portfolio-optimization-engine.server';
import { competitionComplianceFirewall } from './competition-compliance-firewall.server';
import { guestReaccommodationCoordinator } from './guest-reaccommodation-coordinator.server';
import { crossPropertyWorkforce } from './cross-property-workforce.server';
import { sharedResourcesProcurement } from './shared-resources-procurement.server';
import { networkDecisionContract } from './network-decision-contract.server';
import { networkWorkflowCoordinator } from './network-workflow-coordinator.server';

export * from './network-organization-graph.server';
export * from './network-trust-gateway.server';
export * from './federated-analytics-engine.server';
export * from './network-digital-twin.server';
export * from './group-ai-council.server';
export * from './portfolio-optimization-engine.server';
export * from './competition-compliance-firewall.server';
export * from './guest-reaccommodation-coordinator.server';
export * from './cross-property-workforce.server';
export * from './shared-resources-procurement.server';
export * from './network-decision-contract.server';
export * from './network-workflow-coordinator.server';

export function resetAllNetworkServices(): void {
  networkOrganizationGraph.clearAll();
  networkTrustGateway.clearAll();
  federatedAnalyticsEngine.clearAll();
  networkDigitalTwin.clearAll();
  groupAICouncil.clearAll();
  portfolioOptimizationEngine.clearAll();
  competitionComplianceFirewall.clearAll();
  guestReaccommodationCoordinator.clearAll();
  crossPropertyWorkforce.clearAll();
  sharedResourcesProcurement.clearAll();
  networkDecisionContract.clearAll();
  networkWorkflowCoordinator.clearAll();
}

/**
 * Initializes the mandatory Phase 20 Synthetic Five-Hotel Network:
 * - Hotel A: 120 rooms, City Property, Disruption source (US-EAST)
 * - Hotel B: 90 rooms, Same management group, Receiving hotel (US-EAST)
 * - Hotel C: 150 rooms, Resort, Workforce coverage (US-EAST)
 * - Hotel D: 80 rooms, Separate legal entity, Financial restrictions (US-EAST)
 * - Hotel E: 200 rooms, Another region (EU-CENTRAL), Regional data boundary
 */
export function setupSyntheticFiveHotelNetwork() {
  resetAllNetworkServices();

  // 1. Create Core Network
  const network = networkOrganizationGraph.createNetwork({
    id: 'net_apex_luxury_collection',
    networkCode: 'APEX_LUXURY_COLLECTION',
    name: 'Apex Luxury Hotel Collection Network',
    governingOrganizationId: 'org_apex_global',
    governingLegalEntityId: 'legal_apex_holdings',
    headquartersRegion: 'US-EAST',
    defaultCurrency: 'USD',
    status: 'ACTIVE',
  });

  // 2. Register Five Participating Properties
  const propA = networkOrganizationGraph.registerParticipation({
    networkId: network.id,
    propertyId: 'hotel_a',
    tenantId: 'tenant_apex',
    legalEntityId: 'legal_corp_a',
    participationTier: 'CORE',
    status: 'ACTIVE',
    approvedBy: 'GroupExecutiveDirector',
  });

  const propB = networkOrganizationGraph.registerParticipation({
    networkId: network.id,
    propertyId: 'hotel_b',
    tenantId: 'tenant_apex',
    legalEntityId: 'legal_corp_a', // Same management / common ownership
    participationTier: 'CORE',
    status: 'ACTIVE',
    approvedBy: 'GroupExecutiveDirector',
  });

  const propC = networkOrganizationGraph.registerParticipation({
    networkId: network.id,
    propertyId: 'hotel_c',
    tenantId: 'tenant_apex',
    legalEntityId: 'legal_corp_c',
    participationTier: 'STANDARD',
    status: 'ACTIVE',
    approvedBy: 'GroupExecutiveDirector',
  });

  const propD = networkOrganizationGraph.registerParticipation({
    networkId: network.id,
    propertyId: 'hotel_d',
    tenantId: 'tenant_apex_partner',
    legalEntityId: 'legal_corp_d', // Separate legal entity
    participationTier: 'LIMITED',
    status: 'ACTIVE',
    approvedBy: 'GroupExecutiveDirector',
  });

  const propE = networkOrganizationGraph.registerParticipation({
    networkId: network.id,
    propertyId: 'hotel_e',
    tenantId: 'tenant_apex_eu',
    legalEntityId: 'legal_corp_e', // Separate European region
    participationTier: 'STANDARD',
    status: 'ACTIVE',
    approvedBy: 'GroupExecutiveDirector',
  });

  // 3. Establish Legal Relationships
  // Hotel A <-> Hotel B: COMMON_OWNERSHIP
  networkOrganizationGraph.establishRelationship({
    networkId: network.id,
    sourcePropertyId: 'hotel_a',
    targetPropertyId: 'hotel_b',
    relationshipType: 'COMMON_OWNERSHIP',
    legalContractRef: 'AGR-APEX-OWN-2026-001',
    status: 'ACTIVE',
  });

  // Hotel A <-> Hotel C: SHARED_SERVICES_AGREEMENT
  networkOrganizationGraph.establishRelationship({
    networkId: network.id,
    sourcePropertyId: 'hotel_a',
    targetPropertyId: 'hotel_c',
    relationshipType: 'SHARED_SERVICES_AGREEMENT',
    legalContractRef: 'AGR-APEX-SRV-2026-002',
    status: 'ACTIVE',
  });

  // Hotel A <-> Hotel D: LIMITED_COLLABORATION_AGREEMENT
  networkOrganizationGraph.establishRelationship({
    networkId: network.id,
    sourcePropertyId: 'hotel_a',
    targetPropertyId: 'hotel_d',
    relationshipType: 'LIMITED_COLLABORATION_AGREEMENT',
    legalContractRef: 'AGR-APEX-COLLAB-2026-003',
    status: 'ACTIVE',
  });

  // 4. Register Standard Data Sharing Agreements in Trust Gateway
  networkTrustGateway.registerSharingAgreement({
    networkId: network.id,
    purpose: 'PORTFOLIO_REPORTING',
    allowedDataClasses: ['NON_SENSITIVE_METADATA', 'PROPERTY_OPERATIONAL_AGGREGATE', 'GROUP_FINANCIAL_AGGREGATE'],
    permittedPropertyIds: ['hotel_a', 'hotel_b', 'hotel_c', 'hotel_d', 'hotel_e'],
    requiresGuestConsent: false,
    requiresEmployeeConsent: false,
    allowedRegions: ['US-EAST', 'EU-CENTRAL'],
    status: 'ACTIVE',
  });

  networkTrustGateway.registerSharingAgreement({
    networkId: network.id,
    purpose: 'GUEST_REACCOMMODATION',
    allowedDataClasses: ['NON_SENSITIVE_METADATA', 'PROPERTY_OPERATIONAL_AGGREGATE', 'GUEST_PERSONAL_DATA'],
    permittedPropertyIds: ['hotel_a', 'hotel_b', 'hotel_c'],
    requiresGuestConsent: true,
    requiresEmployeeConsent: false,
    allowedRegions: ['US-EAST'],
    status: 'ACTIVE',
  });

  networkTrustGateway.registerSharingAgreement({
    networkId: network.id,
    purpose: 'WORKFORCE_COORDINATION',
    allowedDataClasses: ['NON_SENSITIVE_METADATA', 'EMPLOYEE_PERSONAL_DATA'],
    permittedPropertyIds: ['hotel_a', 'hotel_c'],
    requiresGuestConsent: false,
    requiresEmployeeConsent: true,
    allowedRegions: ['US-EAST'],
    status: 'ACTIVE',
  });

  // 5. Initialize Digital Twin Projections
  networkDigitalTwin.projectPropertyState('init_event_a', {
    propertyId: 'hotel_a',
    networkId: network.id,
    totalRooms: 120,
    availableRooms: 30,
    occupiedRooms: 90,
    outOfOrderRooms: 0,
    cleanRooms: 25,
    dirtyRooms: 5,
    openWorkOrders: 2,
    housekeepingBacklogHours: 1.5,
    onDutyStaffCount: 18,
    energyKwhToday: 1450,
    observedAt: new Date().toISOString(),
    sourceVersion: 1,
  });

  networkDigitalTwin.projectPropertyState('init_event_b', {
    propertyId: 'hotel_b',
    networkId: network.id,
    totalRooms: 90,
    availableRooms: 25,
    occupiedRooms: 65,
    outOfOrderRooms: 0,
    cleanRooms: 20,
    dirtyRooms: 5,
    openWorkOrders: 1,
    housekeepingBacklogHours: 0.8,
    onDutyStaffCount: 14,
    energyKwhToday: 980,
    observedAt: new Date().toISOString(),
    sourceVersion: 1,
  });

  networkDigitalTwin.projectPropertyState('init_event_c', {
    propertyId: 'hotel_c',
    networkId: network.id,
    totalRooms: 150,
    availableRooms: 40,
    occupiedRooms: 110,
    outOfOrderRooms: 0,
    cleanRooms: 35,
    dirtyRooms: 5,
    openWorkOrders: 3,
    housekeepingBacklogHours: 2.0,
    onDutyStaffCount: 24,
    energyKwhToday: 2100,
    observedAt: new Date().toISOString(),
    sourceVersion: 1,
  });

  networkDigitalTwin.projectPropertyState('init_event_d', {
    propertyId: 'hotel_d',
    networkId: network.id,
    totalRooms: 80,
    availableRooms: 15,
    occupiedRooms: 65,
    outOfOrderRooms: 0,
    cleanRooms: 12,
    dirtyRooms: 3,
    openWorkOrders: 1,
    housekeepingBacklogHours: 1.0,
    onDutyStaffCount: 10,
    energyKwhToday: 820,
    observedAt: new Date().toISOString(),
    sourceVersion: 1,
  });

  networkDigitalTwin.projectPropertyState('init_event_e', {
    propertyId: 'hotel_e',
    networkId: network.id,
    totalRooms: 200,
    availableRooms: 50,
    occupiedRooms: 150,
    outOfOrderRooms: 0,
    cleanRooms: 45,
    dirtyRooms: 5,
    openWorkOrders: 4,
    housekeepingBacklogHours: 2.5,
    onDutyStaffCount: 30,
    energyKwhToday: 2800,
    observedAt: new Date().toISOString(),
    sourceVersion: 1,
  });

  // 6. Populate Federated Analytics Metrics
  federatedAnalyticsEngine.registerPropertyMetrics({
    propertyId: 'hotel_a',
    region: 'US-EAST',
    metricVersion: 1,
    currency: 'USD',
    totalRooms: 120,
    availableRooms: 120,
    occupiedRooms: 90,
    roomRevenue: 18000,
    laborExpense: 6500,
    energyKwh: 1450,
    cohortCount: 90,
    freshnessSeconds: 120,
    isOnline: true,
  });

  federatedAnalyticsEngine.registerPropertyMetrics({
    propertyId: 'hotel_b',
    region: 'US-EAST',
    metricVersion: 1,
    currency: 'USD',
    totalRooms: 90,
    availableRooms: 90,
    occupiedRooms: 65,
    roomRevenue: 13000,
    laborExpense: 4800,
    energyKwh: 980,
    cohortCount: 65,
    freshnessSeconds: 150,
    isOnline: true,
  });

  federatedAnalyticsEngine.registerPropertyMetrics({
    propertyId: 'hotel_c',
    region: 'US-EAST',
    metricVersion: 1,
    currency: 'USD',
    totalRooms: 150,
    availableRooms: 150,
    occupiedRooms: 110,
    roomRevenue: 24200,
    laborExpense: 8900,
    energyKwh: 2100,
    cohortCount: 110,
    freshnessSeconds: 90,
    isOnline: true,
  });

  federatedAnalyticsEngine.registerPropertyMetrics({
    propertyId: 'hotel_d',
    region: 'US-EAST',
    metricVersion: 1,
    currency: 'USD',
    totalRooms: 80,
    availableRooms: 80,
    occupiedRooms: 65,
    roomRevenue: 11700,
    laborExpense: 4200,
    energyKwh: 820,
    cohortCount: 65,
    freshnessSeconds: 180,
    isOnline: true,
  });

  federatedAnalyticsEngine.registerPropertyMetrics({
    propertyId: 'hotel_e',
    region: 'EU-CENTRAL',
    metricVersion: 1,
    currency: 'EUR',
    totalRooms: 200,
    availableRooms: 200,
    occupiedRooms: 150,
    roomRevenue: 27000, // in EUR
    laborExpense: 10500,
    energyKwh: 2800,
    cohortCount: 150,
    freshnessSeconds: 210,
    isOnline: true,
  });

  return {
    network,
    properties: { propA, propB, propC, propD, propE },
  };
}
