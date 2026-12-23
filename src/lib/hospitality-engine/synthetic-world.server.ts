/**
 * AI HOTEL OS — AUTONOMOUS WORKSPACE TRANSFORMATION
 * Synthetic Test World Definition:
 * Organization A: Horizon Hotel Group (Horizon Grand: 80 rooms, Horizon Boutique: 30 rooms)
 * Organization B: Independent Hotel Company (Riverstone Hotel: 45 rooms)
 * 19 Explicit Role Identities with Real Tenant/Property Scoping (Zero Fake Demo Login Bypass).
 */

export interface HotelUserSession {
  userId: string;
  email: string;
  fullName: string;
  organizationId: string;
  propertyIds: string[];
  roles: string[];
  permissions: string[];
  isMfaVerified?: boolean;
}

export interface SyntheticProperty {
  propertyId: string;
  organizationId: string;
  name: string;
  roomsCount: number;
  roomCategories: string[];
}

export interface SyntheticWorldState {
  organizations: Record<string, { id: string; name: string }>;
  properties: Record<string, SyntheticProperty>;
  users: Record<string, HotelUserSession>;
}

export function buildSyntheticWorld(): SyntheticWorldState {
  const organizations = {
    org_horizon_group: {
      id: "org_horizon_group",
      name: "Horizon Hotel Group",
    },
    org_independent_co: {
      id: "org_independent_co",
      name: "Independent Hotel Company",
    },
  };

  const properties: Record<string, SyntheticProperty> = {
    prop_horizon_grand: {
      propertyId: "prop_horizon_grand",
      organizationId: "org_horizon_group",
      name: "Horizon Grand Resort & Spa",
      roomsCount: 80,
      roomCategories: ["Deluxe Heritage King", "Executive Suite"],
    },
    prop_horizon_boutique: {
      propertyId: "prop_horizon_boutique",
      organizationId: "org_horizon_group",
      name: "Horizon Boutique Inn",
      roomsCount: 30,
      roomCategories: ["Classic Queen", "Garden Suite"],
    },
    prop_riverstone: {
      propertyId: "prop_riverstone",
      organizationId: "org_independent_co",
      name: "Riverstone Hotel & Suites",
      roomsCount: 45,
      roomCategories: ["River View King", "Superior Twin"],
    },
  };

  const users: Record<string, HotelUserSession> = {
    // 1. Platform Operator
    platform_operator: {
      userId: "usr_plat_op_01",
      email: "operator@hoteljoy.ai",
      fullName: "Platform Super Administrator",
      organizationId: "org_platform",
      propertyIds: ["all"],
      roles: ["super_admin"],
      permissions: [
        "platform.tenant.manage",
        "platform.integrations.manage",
        "platform.support.access.request",
        "platform.releases.manage",
      ],
    },

    // 2. Platform Support Specialist
    platform_support: {
      userId: "usr_plat_supp_02",
      email: "support@hoteljoy.ai",
      fullName: "Level-3 Technical Support Engineer",
      organizationId: "org_platform",
      propertyIds: [],
      roles: ["platform_support"],
      permissions: ["support.case.investigate", "support.diagnostics.read"],
    },

    // 3. White-Label Reseller Owner
    reseller_owner: {
      userId: "usr_reseller_03",
      email: "partner@hospitalitysolutions.com",
      fullName: "Hospitality Solutions Managing Partner",
      organizationId: "org_reseller_hs",
      propertyIds: [],
      roles: ["reseller_owner"],
      permissions: ["reseller.brand.manage", "reseller.customer.provision", "reseller.commission.view"],
    },

    // 4. Hotel Owner A (Horizon Group)
    hotel_owner_a: {
      userId: "usr_owner_a_04",
      email: "owner@horizongroup.com",
      fullName: "Aditya Singhania",
      organizationId: "org_horizon_group",
      propertyIds: ["prop_horizon_grand", "prop_horizon_boutique"],
      roles: ["hotel_owner"],
      permissions: [
        "hotel.settings.manage",
        "hotel.staff.invite",
        "hotel.property.manage",
        "hotel.finance.manage",
        "hotel.launch.activate",
      ],
      isMfaVerified: true,
    },

    // 5. General Manager A1 (Horizon Grand)
    general_manager_a1: {
      userId: "usr_gm_a1_05",
      email: "gm@horizongrand.com",
      fullName: "Rajesh Sharma",
      organizationId: "org_horizon_group",
      propertyIds: ["prop_horizon_grand"],
      roles: ["general_manager"],
      permissions: [
        "pms.operations.manage",
        "staff.schedule.manage",
        "housekeeping.inspect.approve",
        "maintenance.ticket.close",
        "reports.view",
      ],
    },

    // 6. Receptionist A1 (Horizon Grand Front Desk)
    receptionist_a1: {
      userId: "usr_receptionist_06",
      email: "reception@horizongrand.com",
      fullName: "Ananya Patel",
      organizationId: "org_horizon_group",
      propertyIds: ["prop_horizon_grand"],
      roles: ["receptionist"],
      permissions: [
        "pms.reservation.read",
        "pms.checkin.execute",
        "pms.checkout.execute",
        "pms.room.assign",
        "guest.service.read",
      ],
    },

    // 7. OTA Manager A1
    ota_manager_a1: {
      userId: "usr_ota_mgr_07",
      email: "distribution@horizongrand.com",
      fullName: "Karan Mehta",
      organizationId: "org_horizon_group",
      propertyIds: ["prop_horizon_grand"],
      roles: ["general_manager", "receptionist"],
      permissions: [
        "ota.connection.configure",
        "ota.mapping.manage",
        "ota.ari.review",
        "ota.ari.publish.request",
      ],
    },

    // 8. Revenue Manager A1
    revenue_manager_a1: {
      userId: "usr_rev_mgr_08",
      email: "revenue@horizongrand.com",
      fullName: "Meera Sen",
      organizationId: "org_horizon_group",
      propertyIds: ["prop_horizon_grand"],
      roles: ["general_manager"],
      permissions: ["revenue.rate.propose", "revenue.rate.approve", "revenue.forecast.view"],
    },

    // 9. Finance Manager A1
    finance_manager_a1: {
      userId: "usr_fin_mgr_09",
      email: "finance@horizongrand.com",
      fullName: "Sanjay Gupta",
      organizationId: "org_horizon_group",
      propertyIds: ["prop_horizon_grand", "prop_horizon_boutique"],
      roles: ["accountant"],
      permissions: [
        "finance.folio.read",
        "finance.refund.approve",
        "finance.bank_change.request",
        "reports.accounting.read",
      ],
      isMfaVerified: true,
    },

    // 10. Housekeeping Staff A1
    housekeeper_a1: {
      userId: "usr_hk_10",
      email: "housekeeping@horizongrand.com",
      fullName: "Sunita Rao",
      organizationId: "org_horizon_group",
      propertyIds: ["prop_horizon_grand"],
      roles: ["housekeeping"],
      permissions: ["housekeeping.task.read", "housekeeping.task.update"],
    },

    // 11. Maintenance Technician A1
    maintenance_a1: {
      userId: "usr_maint_11",
      email: "engineering@horizongrand.com",
      fullName: "Ramesh Kumar",
      organizationId: "org_horizon_group",
      propertyIds: ["prop_horizon_grand"],
      roles: ["maintenance"],
      permissions: ["maintenance.workorder.manage", "maintenance.workorder.complete"],
    },

    // 12. F&B Manager A1
    fnb_manager_a1: {
      userId: "usr_fnb_12",
      email: "dining@horizongrand.com",
      fullName: "Chef Anthony Rozario",
      organizationId: "org_horizon_group",
      propertyIds: ["prop_horizon_grand"],
      roles: ["restaurant_staff"],
      permissions: ["fnb.menu.manage", "fnb.order.manage", "fnb.roomservice.charge"],
    },

    // 13. Workforce Manager A1
    workforce_manager_a1: {
      userId: "usr_hr_13",
      email: "hr@horizongroup.com",
      fullName: "Pooja Hegde",
      organizationId: "org_horizon_group",
      propertyIds: ["prop_horizon_grand", "prop_horizon_boutique"],
      roles: ["general_manager"],
      permissions: ["workforce.staff.manage", "workforce.schedule.manage", "workforce.training.review"],
    },

    // 14. Group Executive A
    group_executive_a: {
      userId: "usr_exec_14",
      email: "exec@horizongroup.com",
      fullName: "Vijay Singhania",
      organizationId: "org_horizon_group",
      propertyIds: ["prop_horizon_grand", "prop_horizon_boutique"],
      roles: ["hotel_owner"],
      permissions: ["group.portfolio.read", "group.approval.manage", "group.benchmark.view"],
    },

    // 15. AI Builder
    ai_builder: {
      userId: "usr_aibuilder_15",
      email: "ai.studio@horizongroup.com",
      fullName: "Elena Rostova",
      organizationId: "org_horizon_group",
      propertyIds: ["prop_horizon_grand"],
      roles: ["general_manager"],
      permissions: ["ai.agent.build", "ai.agent.test", "ai.agent.publish.request"],
    },

    // 16. Developer User
    developer_user: {
      userId: "usr_dev_16",
      email: "dev@integrations-partner.io",
      fullName: "Marcus Vance",
      organizationId: "org_dev_ecosystem",
      propertyIds: [],
      roles: ["developer"],
      permissions: ["developer.app.manage", "developer.credentials.rotate", "developer.sandbox.use"],
    },

    // 17. Commercial Partner
    commercial_partner: {
      userId: "usr_partner_17",
      email: "referrals@travelbrokers.com",
      fullName: "David Sterling",
      organizationId: "org_partner_tb",
      propertyIds: [],
      roles: ["partner"],
      permissions: ["partner.referral.manage", "partner.commission.view"],
    },

    // 18. Guest User (Vikram Singhania)
    guest_user_vikram: {
      userId: "usr_guest_vikram_18",
      email: "vikram.singhania@corp.com",
      fullName: "Vikram Singhania",
      organizationId: "org_horizon_group",
      propertyIds: ["prop_horizon_grand"],
      roles: ["guest"],
      permissions: ["guest.booking.read_own", "guest.request.create", "guest.folio.read_own"],
    },

    // 19. Hotel B Owner (Independent Hotel Company)
    hotel_owner_b: {
      userId: "usr_owner_b_19",
      email: "owner@riverstonehotel.com",
      fullName: "Praveen Nair",
      organizationId: "org_independent_co",
      propertyIds: ["prop_riverstone"],
      roles: ["hotel_owner"],
      permissions: ["hotel.settings.manage", "hotel.property.manage", "hotel.finance.manage"],
      isMfaVerified: true,
    },
  };

  return { organizations, properties, users };
}
