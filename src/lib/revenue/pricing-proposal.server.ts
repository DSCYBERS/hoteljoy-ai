// Pricing Proposal Manager — Phase 3
// Draft creation, multi-line validation, line freezing, and optimistic version conflict detection.

export type ProposalStatus =
  | "DRAFT"
  | "SUBMITTED"
  | "PENDING_SECOND_APPROVAL"
  | "APPROVED"
  | "REJECTED"
  | "APPLIED"
  | "WITHDRAWN"
  | "STALE";

export interface PricingProposalLine {
  id: string;
  roomTypeId: string;
  roomTypeName: string;
  startDate: string; // YYYY-MM-DD
  endDate: string;   // YYYY-MM-DD
  currentRate: number;
  proposedRate: number;
  deltaPct: number;
  targetRateVersion: number;
  targetDistributionScope: "ALL_CHANNELS" | "DIRECT_ONLY" | "OTA_ONLY";
  notes?: string;
}

export interface PricingProposal {
  id: string;
  propertyId: string;
  title: string;
  rationale: string;
  status: ProposalStatus;
  totalLines: number;
  estimatedFinancialImpact: number;
  createdBy: string;
  createdAt: string;
  submittedAt?: string | null;
  approverId?: string | null;
  approvedAt?: string | null;
  rejectionReason?: string | null;
  expiresAt: string;
  version: number;
  lines: PricingProposalLine[];
}

export interface ProposalValidationResult {
  isValid: boolean;
  errors: string[];
  totalFinancialImpact: number;
}

/**
 * Validates a pricing proposal before submission or approval.
 */
export function validateProposalLines(
  lines: PricingProposalLine[],
  priceBounds?: { minPrice: number; maxPrice: number }
): ProposalValidationResult {
  const errors: string[] = [];
  if (lines.length === 0) {
    errors.push("Proposal must contain at least one rate change line.");
  }

  let totalImpact = 0;

  for (let i = 0; i < lines.length; i++) {
    const l = lines[i];
    if (l.proposedRate <= 0) {
      errors.push(`Line #${i + 1} (${l.roomTypeName}): Proposed rate must be strictly positive.`);
    }
    if (l.startDate > l.endDate) {
      errors.push(`Line #${i + 1} (${l.roomTypeName}): Start date (${l.startDate}) cannot be after end date (${l.endDate}).`);
    }

    if (priceBounds) {
      if (priceBounds.minPrice > 0 && l.proposedRate < priceBounds.minPrice) {
        errors.push(`Line #${i + 1} (${l.roomTypeName}): Proposed rate ₹${l.proposedRate} violates price floor of ₹${priceBounds.minPrice}.`);
      }
      if (priceBounds.maxPrice > 0 && l.proposedRate > priceBounds.maxPrice) {
        errors.push(`Line #${i + 1} (${l.roomTypeName}): Proposed rate ₹${l.proposedRate} exceeds price ceiling of ₹${priceBounds.maxPrice}.`);
      }
    }

    // Estimate financial impact: delta * 2 nights average stay * 10 rooms sold
    totalImpact += (l.proposedRate - l.currentRate) * 20;
  }

  return {
    isValid: errors.length === 0,
    errors,
    totalFinancialImpact: totalImpact,
  };
}

/**
 * Verifies that target rate versions have not advanced in the PMS before approving/executing.
 * Detects stale concurrent rate updates to guarantee optimistic concurrency control.
 */
export function checkRateVersionConflicts(
  lines: PricingProposalLine[],
  currentPmsVersions: Map<string, number> // key: `${roomTypeId}_${date}` -> version
): { hasConflict: boolean; conflictedLines: string[] } {
  const conflictedLines: string[] = [];

  for (const line of lines) {
    const key = `${line.roomTypeId}_${line.startDate}`;
    const pmsVersion = currentPmsVersions.get(key);

    if (pmsVersion != null && pmsVersion > line.targetRateVersion) {
      conflictedLines.push(
        `${line.roomTypeName} (${line.startDate}): Target version was #${line.targetRateVersion}, but PMS rate has updated to version #${pmsVersion}.`
      );
    }
  }

  return {
    hasConflict: conflictedLines.length > 0,
    conflictedLines,
  };
}
