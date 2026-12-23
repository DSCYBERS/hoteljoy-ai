// Approval Control Engine — Phase 3 & Revenue Command Center V2
// RBAC enforcement, Four-Eyes governance, self-approval prevention, expiration checks, dual-approval state machine, and decision auditing.

import type { PricingProposal } from "./pricing-proposal.server";
import { checkRateVersionConflicts } from "./pricing-proposal.server";

export interface ApprovalDecisionInput {
  proposal: PricingProposal;
  deciderUserId: string;
  deciderRoleRank: number; // e.g. from ROLE_RANK
  action: "APPROVE" | "REJECT" | "REQUEST_CHANGES";
  justification: string;
  currentPmsVersions: Map<string, number>;
  allowSelfApprovalOverride?: boolean;
  isSecondApproval?: boolean;
  firstApproverId?: string;
  isCriticalRisk?: boolean;
}

export interface ApprovalResult {
  allowed: boolean;
  httpStatus: number;
  newStatus: PricingProposal["status"] | "PENDING_SECOND_APPROVAL";
  message: string;
  requiresSecondApproval?: boolean;
}

// Role rank minimum: 60 corresponds to revenue_manager / general_manager / hotel_owner / super_admin
const MIN_APPROVER_ROLE_RANK = 60;
const CRITICAL_APPROVER_ROLE_RANK = 80;

/**
 * Validates and executes an approval decision adhering to strict operational governance.
 */
export function evaluateApprovalDecision(input: ApprovalDecisionInput): ApprovalResult {
  const { proposal, deciderUserId, deciderRoleRank, action, justification, currentPmsVersions } = input;

  // 1. Check Role Permission
  if (deciderRoleRank < MIN_APPROVER_ROLE_RANK) {
    return {
      allowed: false,
      httpStatus: 403,
      newStatus: proposal.status,
      message: "Forbidden: You do not possess the required Revenue Manager or General Manager role to approve pricing proposals.",
    };
  }

  // 2. Proposal State Check
  if (proposal.status !== "SUBMITTED" && !(input.isSecondApproval && (proposal.status as string) === "PENDING_SECOND_APPROVAL")) {
    return {
      allowed: false,
      httpStatus: 422,
      newStatus: proposal.status,
      message: `Invalid state: Proposal is currently '${proposal.status}'; cannot be approved or rejected.`,
    };
  }

  // 3. Expiration Check
  if (new Date() > new Date(proposal.expiresAt)) {
    return {
      allowed: false,
      httpStatus: 422,
      newStatus: "STALE",
      message: "Proposal has expired (24h review window lapsed). Please re-evaluate market demand and create a fresh proposal.",
    };
  }

  // 4. Enforce Self-Approval Restriction
  if (proposal.createdBy === deciderUserId && !input.allowSelfApprovalOverride) {
    return {
      allowed: false,
      httpStatus: 422,
      newStatus: proposal.status,
      message: "Governance Violation: Proposal creator cannot approve their own rate proposal. Independent secondary review required.",
    };
  }

  // 4b. Enforce Dual-Approval Independent Reviewer Restriction
  if (input.isSecondApproval && input.firstApproverId && input.firstApproverId === deciderUserId) {
    return {
      allowed: false,
      httpStatus: 422,
      newStatus: proposal.status,
      message: "Governance Violation: Second approver must be distinct from the first approver (Four-Eyes principle).",
    };
  }

  // 5. Handling Rejection or Request Changes
  if (action === "REJECT") {
    if (!justification || justification.trim().length < 5) {
      return {
        allowed: false,
        httpStatus: 400,
        newStatus: proposal.status,
        message: "Mandatory justification note (minimum 5 characters) required when rejecting a proposal.",
      };
    }
    return {
      allowed: true,
      httpStatus: 200,
      newStatus: "REJECTED",
      message: "Proposal rejected and archived with justification.",
    };
  }

  if (action === "REQUEST_CHANGES") {
    return {
      allowed: true,
      httpStatus: 200,
      newStatus: "DRAFT",
      message: "Proposal returned to draft for modification by the creator.",
    };
  }

  // 6. Optimistic Concurrency & Rate Version Revalidation
  const versionConflict = checkRateVersionConflicts(proposal.lines, currentPmsVersions);
  if (versionConflict.hasConflict) {
    return {
      allowed: false,
      httpStatus: 409,
      newStatus: "STALE",
      message: `Rate version conflict: ${versionConflict.conflictedLines.join(" ")}`,
    };
  }

  // 7. Check Dual Approval Thresholds
  const isHighImpact =
    input.isCriticalRisk ||
    Math.abs(proposal.estimatedFinancialImpact) > 50000 ||
    proposal.lines.some((l) => Math.abs(l.deltaPct) > 25);

  if (isHighImpact && !input.isSecondApproval) {
    return {
      allowed: true,
      httpStatus: 200,
      newStatus: "PENDING_SECOND_APPROVAL",
      message: "First approval recorded. Dual-approval policy mandates second executive sign-off (Rank 80+) before execution.",
      requiresSecondApproval: true,
    };
  }

  if (input.isSecondApproval && deciderRoleRank < CRITICAL_APPROVER_ROLE_RANK) {
    return {
      allowed: false,
      httpStatus: 403,
      newStatus: proposal.status,
      message: "Forbidden: Second sign-off on critical rate proposals requires General Manager or Admin rank (Rank 80+).",
    };
  }

  return {
    allowed: true,
    httpStatus: 200,
    newStatus: "APPROVED",
    message: "Proposal approved successfully and queued for safe rate execution.",
  };
}
