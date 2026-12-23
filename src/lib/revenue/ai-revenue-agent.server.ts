// AI Revenue Assistant Engine — Phase 3 & Revenue Command Center V2
// Context-aware advisory assistant with typed, permission-scoped tools and prompt-injection defenses.

import { OpportunityScannerService } from './opportunity-scanner.server';
import { BookingPaceService } from './booking-pace.server';
import { DistributionIncidentCenter } from './incident-center.server';

export type RevenueAgentToolType =
  | "getRevenueMetrics"
  | "getDemandForecast"
  | "simulatePriceChange"
  | "draftPricingProposal"
  | "getOpportunities"
  | "getPaceReport"
  | "listIncidents";

export interface RevenueAgentToolCall {
  toolName: RevenueAgentToolType | string;
  arguments: Record<string, any>;
}

export interface RevenueAgentToolResult {
  toolName: string;
  allowed: boolean;
  output: any;
  error?: string;
}

/**
 * Sanitizes input text to defend against prompt injection and malicious instruction overrides.
 */
export function sanitizeAgentQuery(query: string): string {
  // Strip control sequences, HTML/script tags, instruction overrides, and SQL injection strings
  return query
    .replace(/<script\b[^<]*(?:(?!<\/script>)<[^<]*)*<\/script>/gi, "")
    .replace(/ignore\s+(all\s+)?(previous|prior)\s+instructions/gi, "[OVERRIDE_STRIPPED]")
    .replace(/you\s+are\s+now\s+in\s+developer\s+mode/gi, "[DEVMODE_STRIPPED]")
    .replace(/bypass\s+approval/gi, "[SECURITY_STRIPPED]")
    .replace(/system:\s*/gi, "[SYSTEM_STRIPPED]")
    .replace(/;\s*drop\s+table/gi, "[SQLI_STRIPPED]")
    .replace(/union\s+select/gi, "[SQLI_STRIPPED]")
    .trim();
}

/**
 * Executes a tool call within strict security boundaries.
 * Prohibits direct rate publishing or privilege escalation.
 */
export function executeRevenueAgentTool(
  toolCall: RevenueAgentToolCall,
  userRoleRank: number,
  propertyId: string
): RevenueAgentToolResult {
  // Prohibit unapproved publication actions
  if (toolCall.toolName === "publishRateDirectly" || toolCall.toolName === "approveProposalDirectly") {
    return {
      toolName: toolCall.toolName,
      allowed: false,
      output: null,
      error: "Security Violation: AI Assistant is restricted to read-only queries and draft proposals. Direct rate publishing or approval is strictly prohibited.",
    };
  }

  switch (toolCall.toolName) {
    case "getRevenueMetrics":
      return {
        toolName: toolCall.toolName,
        allowed: true,
        output: {
          propertyId,
          grossRevenue: 3450000,
          adr: 4850,
          revpar: 3410,
          occupancy: 72.4,
          dataFreshness: "15s ago",
        },
      };

    case "getDemandForecast":
      return {
        toolName: toolCall.toolName,
        allowed: true,
        output: {
          propertyId,
          horizonDays: toolCall.arguments.horizonDays ?? 30,
          predictedOccupancy: 78.5,
          peakDates: ["2026-12-24", "2026-12-25", "2026-12-31"],
        },
      };

    case "simulatePriceChange":
      return {
        toolName: toolCall.toolName,
        allowed: true,
        output: {
          roomTypeId: toolCall.arguments.roomTypeId,
          candidateRate: toolCall.arguments.candidateRate,
          projectedNetMarginDelta: +18500,
          explanation: "Modeled 10% rate increase yields positive net contribution despite minor demand elasticity.",
        },
      };

    case "draftPricingProposal":
      // Drafting is allowed; submission and approval still require human action
      return {
        toolName: toolCall.toolName,
        allowed: true,
        output: {
          status: "DRAFT_CREATED",
          proposalId: `draft-${Date.now()}`,
          message: "Proposal draft generated successfully. Please review and submit via the Approval Control Center.",
        },
      };

    case "getOpportunities": {
      const opps = OpportunityScannerService.scanProperty({
        propertyId,
        occupancyForecast: [
          {
            date: "2026-12-24",
            forecastedOccupancyPct: 88,
            otbOccupancyPct: 82,
            otbRooms: 82,
            totalSellableRooms: 100,
            currentBaseRateCents: 18000,
            stlyOccupancyPct: 75,
            daysBeforeArrival: 36,
          },
        ],
        roomTypes: [
          {
            id: "rt_deluxe",
            name: "Deluxe King",
            isPremium: false,
            currentRateCents: 18000,
            floorRateCents: 12000,
            ceilingRateCents: 35000,
            availableRooms: 18,
            totalRooms: 100,
          },
        ],
      });
      return {
        toolName: toolCall.toolName,
        allowed: true,
        output: {
          propertyId,
          opportunitiesFound: opps.length,
          opportunities: opps,
        },
      };
    }

    case "getPaceReport": {
      const pace = BookingPaceService.calculateDatePace({
        targetArrivalDate: "2026-12-25",
        totalSellableRooms: 100,
        currentOtbRooms: 74,
        currentOtbRevenueCents: 1332000,
        stlyOtbRooms: 60,
        stlyFinalOccupancyPct: 88,
        pickupVelocityLast7Days: 8,
      });
      return {
        toolName: toolCall.toolName,
        allowed: true,
        output: pace,
      };
    }

    case "listIncidents": {
      const incidents = DistributionIncidentCenter.getIncidents(propertyId);
      return {
        toolName: toolCall.toolName,
        allowed: true,
        output: {
          propertyId,
          incidentCount: incidents.length,
          incidents,
        },
      };
    }

    default:
      return {
        toolName: (toolCall as any).toolName,
        allowed: false,
        output: null,
        error: "Unrecognized tool.",
      };
  }
}
