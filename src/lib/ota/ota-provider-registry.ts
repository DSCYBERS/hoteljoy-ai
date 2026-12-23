/**
 * Authoritative OTA Provider Capability & Approval Registry
 * Strictly enforces project invariants:
 * - Real connections must be gated by official credentials, partner access,
 *   contractual agreements, and certification requirements.
 * - Never label a provider live before successful real verification.
 */

export type ProviderApprovalStatus =
  | "BLOCKED_EXTERNAL"     // Partner contract or official onboarding required
  | "PENDING_CREDENTIALS"  // Adapter ready, awaiting hotelier credential input
  | "SANDBOX_VERIFIED"     // Verified in provider sandbox environment
  | "CERTIFIED_LIVE";      // Full production two-way sync certified

export interface OtaProviderSpec {
  id: string;
  name: string;
  code: string;
  category: "global_ota" | "regional_ota" | "vacation_rental" | "metasearch";
  authType: "oauth2" | "api_key" | "xml_credentials" | "partner_feed";
  protocol: string;
  capabilities: {
    twoWayAri: boolean;
    inboundReservations: boolean;
    modifications: boolean;
    cancellations: boolean;
    rateParityMonitoring: boolean;
    outboxReconciliation: boolean;
  };
  approvalStatus: ProviderApprovalStatus;
  blockerReason: string;
  requiredFields: string[];
  docUrl: string;
  sandboxSupported: boolean;
}

export const OTA_PROVIDER_REGISTRY: Record<string, OtaProviderSpec> = {
  booking_com: {
    id: "ota-booking-com",
    name: "Booking.com",
    code: "BOOKING_COM",
    category: "global_ota",
    authType: "xml_credentials",
    protocol: "Booking.com Connectivity API v2 (HTTPS/REST/XML)",
    capabilities: {
      twoWayAri: true,
      inboundReservations: true,
      modifications: true,
      cancellations: true,
      rateParityMonitoring: true,
      outboxReconciliation: true,
    },
    approvalStatus: "BLOCKED_EXTERNAL",
    blockerReason: "Requires active Booking.com Connectivity Partner agreement and Machine Account credentials.",
    requiredFields: ["partner_id", "machine_account_id", "machine_account_password", "property_id"],
    docUrl: "https://connectivity.booking.com",
    sandboxSupported: true,
  },
  expedia: {
    id: "ota-expedia",
    name: "Expedia Group",
    code: "EXPEDIA",
    category: "global_ota",
    authType: "api_key",
    protocol: "Expedia Partner Solutions (EPS) / QuickConnect REST",
    capabilities: {
      twoWayAri: true,
      inboundReservations: true,
      modifications: true,
      cancellations: true,
      rateParityMonitoring: true,
      outboxReconciliation: true,
    },
    approvalStatus: "BLOCKED_EXTERNAL",
    blockerReason: "Requires Expedia Group Connectivity Partner certification and production API keys.",
    requiredFields: ["expedia_api_key", "expedia_api_secret", "hotel_id"],
    docUrl: "https://developers.expediagroup.com",
    sandboxSupported: true,
  },
  agoda: {
    id: "ota-agoda",
    name: "Agoda",
    code: "AGODA",
    category: "global_ota",
    authType: "api_key",
    protocol: "Agoda YCS Connectivity API (REST/JSON)",
    capabilities: {
      twoWayAri: true,
      inboundReservations: true,
      modifications: true,
      cancellations: true,
      rateParityMonitoring: false,
      outboxReconciliation: true,
    },
    approvalStatus: "BLOCKED_EXTERNAL",
    blockerReason: "Requires Agoda Connectivity Partner onboarding and YCS hotel mapping confirmation.",
    requiredFields: ["ycs_api_token", "agoda_hotel_id"],
    docUrl: "https://ycs.agoda.com",
    sandboxSupported: true,
  },
  airbnb: {
    id: "ota-airbnb",
    name: "Airbnb",
    code: "AIRBNB",
    category: "vacation_rental",
    authType: "oauth2",
    protocol: "Airbnb Software Partner API v2 (OAuth 2.0 PKCE)",
    capabilities: {
      twoWayAri: true,
      inboundReservations: true,
      modifications: true,
      cancellations: true,
      rateParityMonitoring: false,
      outboxReconciliation: true,
    },
    approvalStatus: "BLOCKED_EXTERNAL",
    blockerReason: "Requires Airbnb Software Partner Program approval and approved OAuth client credentials.",
    requiredFields: ["airbnb_client_id", "airbnb_client_secret", "oauth_refresh_token"],
    docUrl: "https://www.airbnb.com/partner",
    sandboxSupported: false,
  },
  makemytrip: {
    id: "ota-makemytrip",
    name: "MakeMyTrip / Goibibo",
    code: "MMT_GOIBIBO",
    category: "regional_ota",
    authType: "api_key",
    protocol: "IngoMMT Extranet & Channel Partner API (REST)",
    capabilities: {
      twoWayAri: true,
      inboundReservations: true,
      modifications: true,
      cancellations: true,
      rateParityMonitoring: true,
      outboxReconciliation: true,
    },
    approvalStatus: "BLOCKED_EXTERNAL",
    blockerReason: "Requires IngoMMT Enterprise Channel Manager integration contract.",
    requiredFields: ["ingommt_api_key", "ingommt_vendor_code", "hotel_id"],
    docUrl: "https://ingommt.makemytrip.com",
    sandboxSupported: true,
  },
  trip_com: {
    id: "ota-trip-com",
    name: "Trip.com",
    code: "TRIP_COM",
    category: "global_ota",
    authType: "api_key",
    protocol: "Trip.com Global Connectivity Gateway",
    capabilities: {
      twoWayAri: true,
      inboundReservations: true,
      modifications: true,
      cancellations: true,
      rateParityMonitoring: false,
      outboxReconciliation: true,
    },
    approvalStatus: "BLOCKED_EXTERNAL",
    blockerReason: "Requires Trip.com supplier account approval and connectivity credentials.",
    requiredFields: ["trip_api_key", "supplier_id", "hotel_id"],
    docUrl: "https://www.trip.com",
    sandboxSupported: true,
  },
  google_hotels: {
    id: "ota-google-hotels",
    name: "Google Hotels",
    code: "GOOGLE_HOTELS",
    category: "metasearch",
    authType: "partner_feed",
    protocol: "Google Hotel Center XML / Transaction Messages",
    capabilities: {
      twoWayAri: false, // Metasearch receives rates/availability feeds; directs to hotel engine
      inboundReservations: false,
      modifications: false,
      cancellations: false,
      rateParityMonitoring: true,
      outboxReconciliation: false,
    },
    approvalStatus: "BLOCKED_EXTERNAL",
    blockerReason: "Requires verified Google Hotel Center account and approved Price/ARI XML feed.",
    requiredFields: ["hotel_center_account_id", "partner_feed_id"],
    docUrl: "https://support.google.com/hotelcenter",
    sandboxSupported: true,
  },
};

/**
 * Returns truthful, authenticated status for any channel provider.
 * Never defaults to "connected" or "live" without verified credentials.
 */
export function getProviderOperationalStatus(providerCode: string): {
  isConfigured: boolean;
  approvalStatus: ProviderApprovalStatus;
  statusLabel: string;
  blockerReason: string;
} {
  const spec = OTA_PROVIDER_REGISTRY[providerCode.toLowerCase()] ||
    Object.values(OTA_PROVIDER_REGISTRY).find((p) => p.code === providerCode.toUpperCase());

  if (!spec) {
    return {
      isConfigured: false,
      approvalStatus: "BLOCKED_EXTERNAL",
      statusLabel: "Unknown Provider",
      blockerReason: "Unregistered channel provider.",
    };
  }

  return {
    isConfigured: false, // Gated until verified credentials entered
    approvalStatus: spec.approvalStatus,
    statusLabel: spec.approvalStatus === "BLOCKED_EXTERNAL" ? "Partner Approval Required" : spec.approvalStatus,
    blockerReason: spec.blockerReason,
  };
}
