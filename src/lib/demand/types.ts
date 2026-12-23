/**
 * AI HOTEL OS — DEMAND RADAR INTELLIGENCE ENGINE
 * Core Type Definitions, Enums, and Data Contracts
 */

// ---------------------------------------------------------------------------
// 1. DATA CATEGORIES & PROVENANCE
// ---------------------------------------------------------------------------
export type DataCategory =
  | "ACTUAL_OWN_HOTEL_BOOKINGS"
  | "ACTUAL_AUTHORIZED_PORTFOLIO_BOOKINGS"
  | "AGGREGATED_CONSENTED_BOOKING_DATA"
  | "LICENSED_MARKET_BENCHMARK"
  | "OFFICIAL_TOURISM_STATISTIC"
  | "SEARCH_TREND_INDEX"
  | "VERIFIED_EVENT"
  | "EVENT_ATTENDANCE_ESTIMATE"
  | "WEATHER_SIGNAL"
  | "MODEL_FORECAST"
  | "SCENARIO_ASSUMPTION";

// ---------------------------------------------------------------------------
// 2. GEOGRAPHIC ENGINE MODELS
// ---------------------------------------------------------------------------
export interface GeoCountry {
  countryCode: string; // ISO 3166-1 alpha-2 (e.g. "IN", "US")
  countryName: string;
}

export interface GeoState {
  stateCode: string;
  stateName: string;
  countryCode: string;
}

export interface GeoCity {
  cityId: string;
  cityName: string;
  stateCode: string;
  countryCode: string;
  latitude: number;
  longitude: number;
  timezone: string;
  metroAreaPopulation?: number;
}

export interface GeoVenue {
  venueId: string;
  venueName: string;
  cityId: string;
  latitude: number;
  longitude: number;
  capacity?: number;
  venueType: "STADIUM" | "CONVENTION_CENTER" | "ARENA" | "EXHIBITION_GROUND" | "THEATER" | "FESTIVAL_PARK" | "UNIVERSITY";
}

export interface HotelCatchment {
  propertyId: string;
  propertyName: string;
  cityId: string;
  latitude: number;
  longitude: number;
  distanceKmToVenue: number;
  estimatedTravelMinutes: number;
  isWithinCatchment: boolean;
  catchmentRadiusKm: number;
}

// ---------------------------------------------------------------------------
// 3. EVENT CLASSIFICATION & ENTITY MODELS
// ---------------------------------------------------------------------------
export type EventCategory =
  | "CONCERT"
  | "MUSIC_FESTIVAL"
  | "SPORTS"
  | "TRADE_EXHIBITION"
  | "BUSINESS_CONFERENCE"
  | "GOVERNMENT_EVENT"
  | "CULTURAL_FESTIVAL"
  | "RELIGIOUS_FESTIVAL"
  | "EDUCATION"
  | "MEDICAL_CONFERENCE"
  | "ARTS_THEATRE"
  | "TOURISM_FESTIVAL"
  | "COMMUNITY_EVENT"
  | "WEDDING_INDUSTRY"
  | "TECHNOLOGY_EVENT"
  | "OTHER";

export type EventStatus =
  | "ANNOUNCED"
  | "CONFIRMED"
  | "TENTATIVE"
  | "POSTPONED"
  | "CANCELLED"
  | "COMPLETED"
  | "UNKNOWN";

export type AttendanceEvidenceType =
  | "PUBLISHED_OFFICIAL"
  | "LICENSED_PREDICTED"
  | "VENUE_CAPACITY"
  | "ESTIMATED_STATISTICAL"
  | "UNKNOWN";

export type AudienceSegment =
  | "BUSINESS_DELEGATES"
  | "EXHIBITORS"
  | "CONFERENCE_SPEAKERS"
  | "LEISURE_TRAVELERS"
  | "CONCERT_FANS"
  | "SPORTS_FANS"
  | "SPORTS_TEAMS"
  | "ACADEMIC_VISITORS"
  | "VISITING_FAMILIES"
  | "EVENT_PRODUCTION_CREWS"
  | "CULTURAL_VISITORS"
  | "PILGRIMS"
  | "TOUR_OPERATORS"
  | "GENERAL_PUBLIC";

export interface AudienceHypothesis {
  segment: AudienceSegment;
  expectedSharePct: number;
  stayPropensityPct: number; // probability of requiring overnight stay
  averageLengthOfStayDays: number;
  averageGuestsPerRoom: number;
  evidenceSource: string;
  confidenceScore: number; // 0 - 1
}

export interface DemandEvent {
  eventId: string;
  canonicalTitle: string;
  normalizedCategory: EventCategory;
  normalizedSubcategory: string;
  sector?: string;
  organizer?: string;
  venueId: string;
  venueName: string;
  countryCode: string;
  stateCode: string;
  cityId: string;
  cityName: string;
  startDateTime: string; // ISO 8601
  endDateTime: string;   // ISO 8601
  timezone: string;
  eventStatus: EventStatus;
  
  // Attendance & Evidence
  attendanceEvidenceType: AttendanceEvidenceType;
  attendanceCount: number;
  venueCapacity?: number;
  nonlocalVisitorSharePct: number; // e.g. 60% out-of-town
  overnightStayPropensityPct: number; // e.g. 75% need hotel
  
  // Audience Intelligence
  audienceHypotheses: AudienceHypothesis[];
  
  // Sources & Provenance
  primarySourceProvider: string;
  sourceUrl: string;
  observationTimestamp: string;
  lastVerifiedAt: string;
  sourceConfidenceScore: number; // 0 - 1
  isCorroborated: boolean;
  corroboratingSources?: string[];
  licenseTerms: string;
}

// ---------------------------------------------------------------------------
// 4. DATA SOURCE REGISTRY
// ---------------------------------------------------------------------------
export type SourceCredentialOwner =
  | "PLATFORM_MANAGED"
  | "TENANT_AUTHORIZED"
  | "RESELLER_LICENSED"
  | "THIRD_PARTY_LICENSED"
  | "PUBLIC_OFFICIAL_FEED";

export type SourceAuthorizationState =
  | "AUTHORIZED"
  | "PENDING_CONTRACT"
  | "REVOKED"
  | "PUBLIC_UNRESTRICTED";

export interface DemandSourceAdapter {
  providerCode: string;
  providerName: string;
  dataType: DataCategory;
  geographicCoverage: string;
  authenticationRequirements: "API_KEY" | "OAUTH2" | "PUBLIC_OPEN" | "COMMERCIAL_CONTRACT";
  licenseTerms: string;

  // Commercial & Redistribution Rights
  commercialUseAllowed: boolean;
  whiteLabelDisplayAllowed: boolean;
  resellerRedistributionAllowed: boolean;
  storageAllowed: boolean;
  retentionPolicy: string;
  credentialOwner: SourceCredentialOwner;
  currentAuthorization: SourceAuthorizationState;

  allowedDisplayFields: string[];
  allowedStorageFields: string[];
  cacheTtlSeconds: number;
  attributionRequired: boolean;
  attributionText: string;
  rateLimitPerMinute: number;
  updateFrequency: "HOURLY" | "DAILY" | "WEEKLY" | "REALTIME";
  status: "ACTIVE" | "PENDING_CREDENTIALS" | "COMMERCIALLY_GATED" | "DEGRADED" | "OFFLINE";
  lastSuccessfulSync?: string;
  errorMessage?: string;
}

// ---------------------------------------------------------------------------
// 5. FORECASTING & IMPACT MODELS
// ---------------------------------------------------------------------------
export interface DateBookingDemandForecast {
  stayDate: string; // YYYY-MM-DD
  dayOfWeek: string;
  
  // Model A: Baseline
  baselineOccupiedRooms: number;
  baselineOccupancyPct: number;
  onTheBooksRooms: number;
  
  // Model B: Event Uplift
  activeEventsCount: number;
  totalEventUpliftRooms: number;
  eventContributingTitles: string[];
  
  // Final Constrained Forecast
  sellableRoomsCount: number;
  finalPredictedOccupiedRooms: number;
  finalPredictedOccupancyPct: number;
  unmetDemandRooms: number; // rooms demanded beyond hotel physical capacity
  
  // Quantile Confidence Bands
  p10LowerRooms: number;
  p50MedianRooms: number;
  p90UpperRooms: number;
  
  // Quality & Explanation
  uncertaintyMarginPct: number;
  topContributingFactors: string[];
  isLowDataColdStart: boolean;
}

export interface PropertyDemandForecastReport {
  propertyId: string;
  propertyName: string;
  cityId: string;
  cityName: string;
  sellableRooms: number;
  forecastHorizonDays: number;
  generatedAt: string;
  modelVersion: string;
  baselineModel: string;
  eventModel: string;
  dailyForecasts: DateBookingDemandForecast[];
  backtestMetrics: {
    wapePct: number;
    maeRooms: number;
    forecastBiasPct: number;
    coveragePct: number; // P10-P90 hit rate
    upliftVsNaiveGainPct: number;
  };
}

// ---------------------------------------------------------------------------
// 6. ACTIONABLE REVENUE RECOMMENDATIONS & ALERTS
// ---------------------------------------------------------------------------
export type DemandActionType =
  | "RATE_INCREASE_RECOMMENDED"
  | "RATE_PROTECTION_MINIMUM_STAY"
  | "EARLY_BIRD_PACKAGE_RELEASE"
  | "STAFFING_HOUSEKEEPING_SURGE"
  | "GROUP_SALES_OUTREACH"
  | "CANCELLATION_RISK_WARNING";

export interface DemandRecommendation {
  recommendationId: string;
  propertyId: string;
  stayDate: string;
  actionType: DemandActionType;
  title: string;
  description: string;
  evidenceBasedReasoning: string;
  currentRateCents: number;
  proposedRateCents: number;
  estimatedRevenueGainCents: number;
  confidenceScore: number;
  status: "PROPOSED" | "APPROVED" | "REJECTED" | "EXECUTED";
  requiresHumanApproval: boolean;
  approvedByUserId?: string;
  approvedAt?: string;
}

export interface DemandAlert {
  alertId: string;
  propertyId: string;
  cityId: string;
  severity: "INFO" | "WARNING" | "CRITICAL" | "OPPORTUNITY";
  title: string;
  message: string;
  affectedDates: string[];
  sourceUrl?: string;
  createdAt: string;
  isRead: boolean;
}

// ---------------------------------------------------------------------------
// 7. CITY & STATE DEMAND METRICS
// ---------------------------------------------------------------------------
export interface CityDemandSummary {
  cityId: string;
  cityName: string;
  stateCode: string;
  countryCode: string;
  
  // 1. Observed Hotel Bookings (Own Property / Consented)
  observedPmsOccRatePct: number;
  observedPmsAdrCents: number;
  observedBookingPickupPct: number;
  
  // 2. Official Regional Tourism Statistics
  officialAnnualTouristVisits: number;
  officialTourismTrendPct: number;
  officialReportingYear: number;
  
  // 3. Search Interest Index
  searchInterestIndex: number; // 0 - 100
  searchInterestTrendPct: number;
  
  // 4. Modeled Upcoming Event Pressure
  upcomingEventsCount: number;
  totalExpectedEventAttendees: number;
  modeledAccommodationDemandScore: number; // 0 - 100
  topUpcomingEvents: Array<{ title: string; startDate: string; category: EventCategory; attendance: number }>;
}
