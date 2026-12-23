// Distribution Monitor Engine — Phase 3
// Observes multi-channel rate pushes, tracks provider acknowledgments, and isolates failures.

export type OtaDeliveryState =
  | "QUEUED"
  | "APPLIED_TO_PMS"
  | "DISTRIBUTING"
  | "ACKNOWLEDGED"
  | "VERIFIED"
  | "FAILED";

export interface ChannelDeliveryStatus {
  channelSlug: string;
  channelName: string;
  state: OtaDeliveryState;
  lastAttemptAt?: string;
  acknowledgedAt?: string;
  retryCount: number;
  httpStatus?: number;
  errorCode?: string | null;
  errorMessage?: string | null;
}

export interface DistributionBatchStatus {
  executionId: string;
  proposalId: string;
  overallState: "IN_PROGRESS" | "COMPLETED" | "PARTIALLY_FAILED" | "FAILED";
  channelsCount: number;
  acknowledgedCount: number;
  failedCount: number;
  channelStatuses: ChannelDeliveryStatus[];
}

/**
 * Computes consolidated multi-channel rate distribution status.
 */
export function evaluateDistributionBatchStatus(
  executionId: string,
  proposalId: string,
  statuses: ChannelDeliveryStatus[]
): DistributionBatchStatus {
  const acknowledged = statuses.filter((s) => s.state === "ACKNOWLEDGED" || s.state === "VERIFIED").length;
  const failed = statuses.filter((s) => s.state === "FAILED").length;
  const inProgress = statuses.filter((s) => s.state === "QUEUED" || s.state === "DISTRIBUTING" || s.state === "APPLIED_TO_PMS").length;

  let overall: DistributionBatchStatus["overallState"] = "IN_PROGRESS";
  if (inProgress === 0) {
    if (failed === 0) overall = "COMPLETED";
    else if (acknowledged > 0) overall = "PARTIALLY_FAILED";
    else overall = "FAILED";
  }

  return {
    executionId,
    proposalId,
    overallState: overall,
    channelsCount: statuses.length,
    acknowledgedCount: acknowledged,
    failedCount: failed,
    channelStatuses: statuses,
  };
}
