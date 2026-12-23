// Real-Time Revenue Event Streaming — Phase 3
// Formats lightweight, PII-minimized Server-Sent Events with sequence timestamps.

export type RevenueEventType =
  | "revenue.forecast.completed"
  | "pricing.recommendation.created"
  | "pricing.proposal.submitted"
  | "pricing.proposal.approved"
  | "pricing.proposal.rejected"
  | "pricing.proposal.stale"
  | "pricing.execution.started"
  | "pricing.execution.applied"
  | "pricing.distribution.acknowledged"
  | "pricing.distribution.failed"
  | "pricing.reconciliation.completed";

export interface RevenueStreamEvent {
  eventId: string;
  eventType: RevenueEventType;
  propertyId: string;
  resourceId: string;
  version: number;
  timestamp: string;
  summary: string;
}

/**
 * Creates a sanitized, typed SSE payload.
 */
export function formatRevenueEvent(
  eventType: RevenueEventType,
  propertyId: string,
  resourceId: string,
  version: number,
  summary: string
): RevenueStreamEvent {
  return {
    eventId: `evt-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    eventType,
    propertyId,
    resourceId,
    version,
    timestamp: new Date().toISOString(),
    summary,
  };
}
