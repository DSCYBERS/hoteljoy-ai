// Safe Rate Execution Engine — Phase 3
// Atomic PMS rate application, Outbox distribution event generation, and execution tracking.

import type { PricingProposal } from "./pricing-proposal.server";

export interface PricingExecutionRecord {
  id: string;
  proposalId: string;
  executedBy: string;
  executedAt: string;
  status: "QUEUED" | "APPLIED_TO_PMS" | "DISTRIBUTING" | "ACKNOWLEDGED" | "FAILED";
  linesApplied: number;
  queuedDistributionJobsCount: number;
  targetChannels: string[];
  acknowledgedChannels: string[];
  failedChannels: string[];
  outboxEventId: string;
}

export interface ExecutionValidationResult {
  canExecute: boolean;
  httpStatus: number;
  reason?: string;
}

/**
 * Validates whether an approved proposal is ready for execution.
 * Enforces idempotency and ensures stale or non-approved proposals cannot execute.
 */
export function validateProposalForExecution(proposal: PricingProposal): ExecutionValidationResult {
  if (proposal.status === "APPLIED") {
    return {
      canExecute: false,
      httpStatus: 200, // Idempotent: already applied
      reason: "Proposal has already been executed to canonical PMS rates.",
    };
  }

  if (proposal.status !== "APPROVED") {
    return {
      canExecute: false,
      httpStatus: 422,
      reason: `Cannot execute rate proposal in '${proposal.status}' state. Only 'APPROVED' proposals can be applied.`,
    };
  }

  return { canExecute: true, httpStatus: 200 };
}

/**
 * Simulates or structures the atomic database execution payload.
 */
export function buildAtomicExecutionPayload(
  proposal: PricingProposal,
  userId: string,
  connectedChannels: { id: string; slug: string }[]
): PricingExecutionRecord {
  const executionId = `exec-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
  const outboxId = `outbox-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;

  return {
    id: executionId,
    proposalId: proposal.id,
    executedBy: userId,
    executedAt: new Date().toISOString(),
    status: "APPLIED_TO_PMS",
    linesApplied: proposal.lines.length,
    queuedDistributionJobsCount: connectedChannels.length,
    targetChannels: connectedChannels.map((c) => c.slug),
    acknowledgedChannels: [],
    failedChannels: [],
    outboxEventId: outboxId,
  };
}
