/**
 * AI HOTEL OS — DEMAND RADAR REVENUE RECOMMENDER & ALERTS ENGINE
 * Generates evidence-based pricing proposals, minimum stay rules, staffing advisories,
 * and maintains human-in-the-loop approval gates.
 */

import type { DemandActionType, DemandAlert, DemandRecommendation } from "./types";
import { DemandForecastEngine } from "./forecast-engine.server";

export class RevenueRecommenderService {
  private static recommendations: Map<string, DemandRecommendation> = new Map();
  private static alerts: Map<string, DemandAlert> = new Map();

  static {
    this.seedInitialRecommendationsAndAlerts();
  }

  private static seedInitialRecommendationsAndAlerts(): void {
    // Generate sample recommendations for Horizon Grand
    const recs: DemandRecommendation[] = [
      {
        recommendationId: "rec_vg_2027_rate_increase",
        propertyId: "prop_horizon_grand",
        stayDate: "2027-01-10",
        actionType: "RATE_INCREASE_RECOMMENDED",
        title: "Dynamic Rate Increase: +22% for Vibrant Gujarat 2027 Exhibition",
        description: "High compression detected: 45,000 international trade delegates expected at Mahatma Mandir (12 km away). Forecast occupancy reaches 94% with 11 unmet room demand.",
        evidenceBasedReasoning: "Historical corporate delegate willingness to pay + Mahatma Mandir venue capacity constraint. Expected ADR lift from ₹6,500 to ₹7,950 without sacrificing occupancy.",
        currentRateCents: 650000,
        proposedRateCents: 795000,
        estimatedRevenueGainCents: 11600000, // ₹1,16,000 net lift across 80 rooms
        confidenceScore: 0.94,
        status: "PROPOSED",
        requiresHumanApproval: true,
      },
      {
        recommendationId: "rec_ipl_2027_min_stay",
        propertyId: "prop_horizon_grand",
        stayDate: "2027-05-30",
        actionType: "RATE_PROTECTION_MINIMUM_STAY",
        title: "Enforce 2-Night Minimum Stay: IPL 2027 Final Match Weekend",
        description: "110,000 stadium spectators expected. Apply 2-night minimum restriction (May 29 - May 31) to prevent isolated single-night gaps and protect weekend yield.",
        evidenceBasedReasoning: "Sports tourism historical pace demonstrates 70% overnight stay propensity with travelers arriving on match eve. High weekend turnover risk mitigated by length-of-stay restriction.",
        currentRateCents: 650000,
        proposedRateCents: 850000,
        estimatedRevenueGainCents: 16000000, // ₹1,60,000 net gain
        confidenceScore: 0.91,
        status: "PROPOSED",
        requiresHumanApproval: true,
      },
      {
        recommendationId: "rec_kite_fest_fnb_surge",
        propertyId: "prop_horizon_grand",
        stayDate: "2027-01-14",
        actionType: "STAFFING_HOUSEKEEPING_SURGE",
        title: "Staffing & Housekeeping Surge Advisory: Uttarayan Kite Festival",
        description: "Rooftop terrace and banquet F&B demand will peak alongside full hotel turnover. Recommend scheduling 3 additional housekeeping shifts and extended rooftop banquet staffing.",
        evidenceBasedReasoning: "Uttarayan festival tradition includes all-day rooftop kite flying and high guest turnover. Increased room check-ins expected between 11:00 and 14:00.",
        currentRateCents: 650000,
        proposedRateCents: 650000,
        estimatedRevenueGainCents: 4500000, // ₹45,000 ancillary dining revenue
        confidenceScore: 0.88,
        status: "PROPOSED",
        requiresHumanApproval: true,
      },
    ];

    for (const r of recs) {
      this.recommendations.set(r.recommendationId, r);
    }

    // Seed Initial Alerts
    const initialAlerts: DemandAlert[] = [
      {
        alertId: "alt_vg_announcement",
        propertyId: "prop_horizon_grand",
        cityId: "city_ahmedabad",
        severity: "OPPORTUNITY",
        title: "Major Event Discovered: Vibrant Gujarat 2027 Announced",
        message: "Official schedule released for Vibrant Gujarat Global Summit (Jan 10-13, 2027). Expected 45,000 attendees at Mahatma Mandir. 3 pricing recommendations prepared for review.",
        affectedDates: ["2027-01-10", "2027-01-11", "2027-01-12", "2027-01-13"],
        sourceUrl: "https://vibrantgujarat.com",
        createdAt: "2026-11-19T06:30:00Z",
        isRead: false,
      },
      {
        alertId: "alt_ipl_final_catchment",
        propertyId: "prop_horizon_grand",
        cityId: "city_ahmedabad",
        severity: "CRITICAL",
        title: "High Compression Alert: IPL 2027 Final Match (Narendra Modi Stadium)",
        message: "Narendra Modi Stadium (132k capacity) is within 14 km catchment radius. Projected city-wide occupancy >98%. Recommend immediate rate review before OTA auto-pickup exhausts remaining inventory.",
        affectedDates: ["2027-05-30", "2027-05-31"],
        sourceUrl: "https://iplt20.com",
        createdAt: "2026-11-18T19:00:00Z",
        isRead: false,
      },
    ];

    for (const a of initialAlerts) {
      this.alerts.set(a.alertId, a);
    }
  }

  public static listRecommendations(propertyId: string): DemandRecommendation[] {
    const list = Array.from(this.recommendations.values()).filter((r) => r.propertyId === propertyId);
    if (list.length === 0) {
      return Array.from(this.recommendations.values());
    }
    return list;
  }

  public static getRecommendation(recId: string): DemandRecommendation | undefined {
    return this.recommendations.get(recId);
  }

  /**
   * Approves a pricing or inventory proposal with strict RBAC authority.
   */
  public static approveRecommendation(params: {
    recommendationId: string;
    approverUserId: string;
    approverRole: string;
  }): DemandRecommendation {
    const rec = this.recommendations.get(params.recommendationId);
    if (!rec) {
      throw new Error(`Recommendation '${params.recommendationId}' not found.`);
    }

    const permittedRoles = ["revenue_manager", "hotel_owner", "general_manager", "super_admin"];
    if (!permittedRoles.includes(params.approverRole)) {
      throw new Error(
        `Unauthorized: Role '${params.approverRole}' cannot approve revenue proposals. Required roles: ${permittedRoles.join(", ")}`
      );
    }

    rec.status = "APPROVED";
    rec.approvedByUserId = params.approverUserId;
    rec.approvedAt = new Date().toISOString();

    return rec;
  }

  public static listAlerts(propertyId: string): DemandAlert[] {
    return Array.from(this.alerts.values()).filter((a) => a.propertyId === propertyId);
  }

  public static markAlertRead(alertId: string): void {
    const alert = this.alerts.get(alertId);
    if (alert) {
      alert.isRead = true;
    }
  }
}
