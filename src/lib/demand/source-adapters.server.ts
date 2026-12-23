/**
 * AI HOTEL OS — DEMAND RADAR INTERNET DATA SOURCE ADAPTER REGISTRY
 * Manages authorized event providers, licensed datasets, weather signals, and rate-limited ingestion.
 * Enforces contractual license terms and prevents unauthorized white-label reseller redistribution.
 */

import type { DemandSourceAdapter } from "./types";

export class SourceAdapterRegistry {
  private static adapters: Map<string, DemandSourceAdapter> = new Map([
    [
      "src_ticketmaster",
      {
        providerCode: "src_ticketmaster",
        providerName: "Ticketmaster Discovery API v2",
        dataType: "VERIFIED_EVENT",
        geographicCoverage: "Global (North America, UK, Europe, Select APAC)",
        authenticationRequirements: "API_KEY",
        licenseTerms: "Approved Developer Terms. Real-time query caching limited to 24h. No bulk offline resale or reseller redistribution.",
        commercialUseAllowed: true,
        whiteLabelDisplayAllowed: true,
        resellerRedistributionAllowed: false, // Contractually forbidden from syndicating to independent resellers
        storageAllowed: false, // Ephemeral caching only
        retentionPolicy: "EPHEMERAL_CACHE_MAX_24H",
        credentialOwner: "PLATFORM_MANAGED",
        currentAuthorization: "AUTHORIZED",
        allowedDisplayFields: ["canonicalTitle", "startDateTime", "venueName", "category", "sourceUrl"],
        allowedStorageFields: ["eventId", "startDateTime", "venueId", "attendanceCount", "category"],
        cacheTtlSeconds: 86400, // 24h
        attributionRequired: true,
        attributionText: "Events powered by Ticketmaster Discovery API.",
        rateLimitPerMinute: 300,
        updateFrequency: "DAILY",
        status: "ACTIVE",
        lastSuccessfulSync: "2026-11-19T06:00:00Z",
      },
    ],
    [
      "src_predicthq",
      {
        providerCode: "src_predicthq",
        providerName: "PredictHQ Event Intelligence",
        dataType: "EVENT_ATTENDANCE_ESTIMATE",
        geographicCoverage: "Global Enterprise",
        authenticationRequirements: "COMMERCIAL_CONTRACT",
        licenseTerms: "Commercial Subscription. Requires paid enterprise contract for live production queries. Reseller redistribution prohibited.",
        commercialUseAllowed: true,
        whiteLabelDisplayAllowed: true,
        resellerRedistributionAllowed: false,
        storageAllowed: true,
        retentionPolicy: "AGGREGATE_METRICS_90D",
        credentialOwner: "PLATFORM_MANAGED",
        currentAuthorization: "PENDING_CONTRACT",
        allowedDisplayFields: ["predictedAttendance", "phqRank", "aviationImpact", "accommodationDemandScore"],
        allowedStorageFields: ["eventId", "predictedAttendance", "phqRank", "stayPropensityPct"],
        cacheTtlSeconds: 43200, // 12h
        attributionRequired: true,
        attributionText: "Enriched event attendance intelligence provided by PredictHQ.",
        rateLimitPerMinute: 60,
        updateFrequency: "DAILY",
        status: "COMMERCIALLY_GATED",
        lastSuccessfulSync: undefined,
        errorMessage: "Commercial enterprise API credentials pending organization contract execution.",
      },
    ],
    [
      "src_incredible_india",
      {
        providerCode: "src_incredible_india",
        providerName: "Incredible India National Tourism Calendar",
        dataType: "OFFICIAL_TOURISM_STATISTIC",
        geographicCoverage: "India (All 28 States & 8 Union Territories)",
        authenticationRequirements: "PUBLIC_OPEN",
        licenseTerms: "Open Government Data License - India (OGDL). Attribution required. Public redistribution allowed.",
        commercialUseAllowed: true,
        whiteLabelDisplayAllowed: true,
        resellerRedistributionAllowed: true, // OGDL permits public redistribution with attribution
        storageAllowed: true,
        retentionPolicy: "UNRESTRICTED_ATTRIBUTED",
        credentialOwner: "PUBLIC_OFFICIAL_FEED",
        currentAuthorization: "PUBLIC_UNRESTRICTED",
        allowedDisplayFields: ["canonicalTitle", "dates", "stateName", "culturalSignificance", "sourceUrl"],
        allowedStorageFields: ["eventId", "dates", "stateCode", "category"],
        cacheTtlSeconds: 604800, // 7 days
        attributionRequired: true,
        attributionText: "Official festival calendar provided by Ministry of Tourism, Government of India.",
        rateLimitPerMinute: 60,
        updateFrequency: "WEEKLY",
        status: "ACTIVE",
        lastSuccessfulSync: "2026-11-19T04:30:00Z",
      },
    ],
    [
      "src_tourism_data_portal",
      {
        providerCode: "src_tourism_data_portal",
        providerName: "India Tourism Data Portal (Data.gov.in)",
        dataType: "OFFICIAL_TOURISM_STATISTIC",
        geographicCoverage: "India State & Regional Portals",
        authenticationRequirements: "PUBLIC_OPEN",
        licenseTerms: "OGDL License. Reporting periods are monthly/annual retrospective statistical summaries.",
        commercialUseAllowed: true,
        whiteLabelDisplayAllowed: true,
        resellerRedistributionAllowed: true,
        storageAllowed: true,
        retentionPolicy: "ANNUAL_STATISTICS_ARCHIVE",
        credentialOwner: "PUBLIC_OFFICIAL_FEED",
        currentAuthorization: "PUBLIC_UNRESTRICTED",
        allowedDisplayFields: ["stateName", "annualVisitsDomestic", "annualVisitsForeign", "reportingYear"],
        allowedStorageFields: ["stateCode", "annualVisitsDomestic", "annualVisitsForeign", "reportingYear"],
        cacheTtlSeconds: 2592000, // 30 days
        attributionRequired: true,
        attributionText: "Regional tourism volumes sourced from Ministry of Tourism Statistical Surveys.",
        rateLimitPerMinute: 120,
        updateFrequency: "WEEKLY",
        status: "ACTIVE",
        lastSuccessfulSync: "2026-11-18T18:00:00Z",
      },
    ],
    [
      "src_open_meteo",
      {
        providerCode: "src_open_meteo",
        providerName: "Open-Meteo Weather API",
        dataType: "WEATHER_SIGNAL",
        geographicCoverage: "Global High-Resolution Coordinates",
        authenticationRequirements: "PUBLIC_OPEN",
        licenseTerms: "Open database attribution. Safe weather disruption indicators for travel forecasts.",
        commercialUseAllowed: true,
        whiteLabelDisplayAllowed: true,
        resellerRedistributionAllowed: true,
        storageAllowed: false,
        retentionPolicy: "EPHEMERAL_CACHE_6H",
        credentialOwner: "PUBLIC_OFFICIAL_FEED",
        currentAuthorization: "PUBLIC_UNRESTRICTED",
        allowedDisplayFields: ["temperatureMax", "precipitationMm", "weatherCode", "disruptionRisk"],
        allowedStorageFields: ["cityId", "date", "weatherCode", "disruptionRisk"],
        cacheTtlSeconds: 21600, // 6 hours
        attributionRequired: true,
        attributionText: "Weather forecast data courtesy of Open-Meteo.com.",
        rateLimitPerMinute: 1000,
        updateFrequency: "HOURLY",
        status: "ACTIVE",
        lastSuccessfulSync: "2026-11-19T08:00:00Z",
      },
    ],
    [
      "src_google_trends",
      {
        providerCode: "src_google_trends",
        providerName: "Google Trends Official Travel Search API",
        dataType: "SEARCH_TREND_INDEX",
        geographicCoverage: "Global City & Sub-Region Indices",
        authenticationRequirements: "API_KEY",
        licenseTerms: "Early Access Alpha Program. Relative search volume index (0-100), not absolute user queries. Syndication restricted.",
        commercialUseAllowed: true,
        whiteLabelDisplayAllowed: true,
        resellerRedistributionAllowed: false,
        storageAllowed: true,
        retentionPolicy: "INDEX_SCORES_30D",
        credentialOwner: "PLATFORM_MANAGED",
        currentAuthorization: "AUTHORIZED",
        allowedDisplayFields: ["searchInterestIndex", "weeklyDeltaPct", "topKeywordThemes"],
        allowedStorageFields: ["cityId", "weekDate", "searchInterestIndex"],
        cacheTtlSeconds: 86400,
        attributionRequired: true,
        attributionText: "Travel search interest powered by Google Trends API.",
        rateLimitPerMinute: 60,
        updateFrequency: "DAILY",
        status: "PENDING_CREDENTIALS",
        lastSuccessfulSync: undefined,
        errorMessage: "Google Trends official API access under technical preview review.",
      },
    ],
    [
      "src_official_venues",
      {
        providerCode: "src_official_venues",
        providerName: "Direct Venue & Convention Bureau Calendars",
        dataType: "VERIFIED_EVENT",
        geographicCoverage: "Partner Convention Centers (Mahatma Mandir, JECC, Jio World, Moscone)",
        authenticationRequirements: "PUBLIC_OPEN",
        licenseTerms: "Official public schedules published by event venues for public attendance. Open redistribution permitted.",
        commercialUseAllowed: true,
        whiteLabelDisplayAllowed: true,
        resellerRedistributionAllowed: true,
        storageAllowed: true,
        retentionPolicy: "CALENDAR_SEASON_ARCHIVE",
        credentialOwner: "PUBLIC_OFFICIAL_FEED",
        currentAuthorization: "PUBLIC_UNRESTRICTED",
        allowedDisplayFields: ["canonicalTitle", "dates", "venueName", "organizer", "sector"],
        allowedStorageFields: ["eventId", "dates", "venueId", "organizer", "sector"],
        cacheTtlSeconds: 86400,
        attributionRequired: true,
        attributionText: "Exhibition and conference dates verified directly with venue authorities.",
        rateLimitPerMinute: 60,
        updateFrequency: "DAILY",
        status: "ACTIVE",
        lastSuccessfulSync: "2026-11-19T07:15:00Z",
      },
    ],
  ]);

  public static listAdapters(): DemandSourceAdapter[] {
    return Array.from(this.adapters.values());
  }

  public static getAdapter(providerCode: string): DemandSourceAdapter | undefined {
    return this.adapters.get(providerCode);
  }

  /**
   * Enforces contractual source licensing rights for different consumer types.
   */
  public static checkSourceAccess(params: {
    providerCode: string;
    consumerType: "HOTEL_TENANT" | "WHITE_LABEL_RESELLER" | "PLATFORM_OPERATOR";
    tenantPlanTier?: string;
  }): { allowed: boolean; reason?: string } {
    const adapter = this.adapters.get(params.providerCode);
    if (!adapter) {
      return { allowed: false, reason: `Unknown source adapter '${params.providerCode}'.` };
    }

    if (adapter.status === "OFFLINE" || adapter.status === "DEGRADED") {
      return { allowed: false, reason: `Source '${adapter.providerName}' is currently ${adapter.status}.` };
    }

    if (adapter.status === "COMMERCIALLY_GATED") {
      return {
        allowed: false,
        reason: `Contractual gate: Source '${adapter.providerName}' requires enterprise commercial contract execution.`,
      };
    }

    // Reseller Redistribution Boundary Check
    if (params.consumerType === "WHITE_LABEL_RESELLER" && !adapter.resellerRedistributionAllowed) {
      return {
        allowed: false,
        reason: `Contractual license restriction: Source '${adapter.providerName}' is licensed for direct platform use only and strictly prohibits white-label reseller redistribution.`,
      };
    }

    return { allowed: true };
  }

  public static updateAdapterStatus(
    providerCode: string,
    status: DemandSourceAdapter["status"],
    errorMessage?: string
  ): void {
    const adapter = this.adapters.get(providerCode);
    if (adapter) {
      adapter.status = status;
      adapter.errorMessage = errorMessage;
      if (status === "ACTIVE") {
        adapter.lastSuccessfulSync = new Date().toISOString();
      }
    }
  }
}
