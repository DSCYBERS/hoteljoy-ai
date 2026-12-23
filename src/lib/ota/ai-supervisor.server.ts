// AI Distribution Supervisor — Phase 2.5
// Advisory operations layer providing intelligent diagnostics, anomaly detection, and human-in-the-loop recommendations.

export interface DistributionHealthAudit {
  connectedChannelsCount: number;
  failingChannelsCount: number;
  openOverbookingCasesCount: number;
  staleChannelsCount: number;
  rateParityBreachesCount: number;
  unresolvedSyncJobsCount: number;
}

export interface SupervisorRecommendation {
  id: string;
  category: "OVERBOOKING" | "RATE_PARITY" | "MAPPING" | "CIRCUIT_BREAKER" | "CHANNEL_HEALTH";
  severity: "INFO" | "WARNING" | "CRITICAL";
  title: string;
  explanation: string;
  suggestedAction: string;
  requiresStaffApproval: boolean;
  supportingData: Record<string, any>;
}

export interface SupervisorBriefing {
  generatedAt: string;
  systemHealthSummary: string;
  recommendations: SupervisorRecommendation[];
}

/**
 * Deterministically generates an AI supervisor briefing based on live distribution events.
 * Operates safely without external API dependencies.
 */
export function generateSupervisorBriefing(
  audit: DistributionHealthAudit
): SupervisorBriefing {
  const recommendations: SupervisorRecommendation[] = [];

  if (audit.openOverbookingCasesCount > 0) {
    recommendations.push({
      id: "REC-OVERBOOKING",
      category: "OVERBOOKING",
      severity: "CRITICAL",
      title: "Immediate Overbooking Resolution Required",
      explanation: `${audit.openOverbookingCasesCount} active inventory deficit(s) detected across connected OTA channels.`,
      suggestedAction: "Open Overbooking Resolution Desk to assign upgrades or relocate affected guests.",
      requiresStaffApproval: true,
      supportingData: { count: audit.openOverbookingCasesCount },
    });
  }

  if (audit.rateParityBreachesCount > 0) {
    recommendations.push({
      id: "REC-PARITY",
      category: "RATE_PARITY",
      severity: "WARNING",
      title: "Rate Parity Leak Detected",
      explanation: `${audit.rateParityBreachesCount} external storefront(s) are undercutting direct hotel website pricing.`,
      suggestedAction: "Review channel markup percentages or push updated derived rate plans.",
      requiresStaffApproval: true,
      supportingData: { breaches: audit.rateParityBreachesCount },
    });
  }

  if (audit.failingChannelsCount > 0) {
    recommendations.push({
      id: "REC-HEALTH",
      category: "CHANNEL_HEALTH",
      severity: "CRITICAL",
      title: "OTA Partner Connectivity Outage",
      explanation: `${audit.failingChannelsCount} channel(s) are reporting HTTP failures or authentication errors.`,
      suggestedAction: "Check credential expiration dates and review provider error logs in Observability.",
      requiresStaffApproval: true,
      supportingData: { failingCount: audit.failingChannelsCount },
    });
  }

  if (audit.staleChannelsCount > 0) {
    recommendations.push({
      id: "REC-STALE",
      category: "CIRCUIT_BREAKER",
      severity: "WARNING",
      title: "Stale Inventory Synchronization",
      explanation: `${audit.staleChannelsCount} channel(s) have not acknowledged latest ARI inventory updates within the 15-minute SLA.`,
      suggestedAction: "Trigger manual reconciliation sync to re-align external extranets.",
      requiresStaffApproval: false,
      supportingData: { staleChannels: audit.staleChannelsCount },
    });
  }

  const overallHealth =
    audit.failingChannelsCount > 0 || audit.openOverbookingCasesCount > 0
      ? "ATTENTION REQUIRED"
      : audit.rateParityBreachesCount > 0 || audit.staleChannelsCount > 0
      ? "DEGRADED"
      : "OPTIMAL";

  const systemHealthSummary =
    `Distribution Status: ${overallHealth}. ` +
    `Managing ${audit.connectedChannelsCount} connected channels. ` +
    `${recommendations.length} action item(s) pending operational review.`;

  return {
    generatedAt: new Date().toISOString(),
    systemHealthSummary,
    recommendations,
  };
}
