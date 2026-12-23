// Advanced Master Inventory Engine — Phase 2.1
// Centralized inventory allocation, contractual allotments, safety buffers, and pool reconciliation.

export interface InventoryAllocationPolicy {
  roomTypeId: string;
  totalPhysicalCapacity: number;
  safetyBuffer: number; // Rooms held back from all OTAs to protect direct/walk-in demand
  maintenanceBlocked: number;
  groupBlocks: number;
  tentativeHolds: number;
  isPropertyClosed: boolean;
  channelAllotments: ChannelAllotment[];
}

export interface ChannelAllotment {
  connectionId: string;
  channelName: string;
  allotmentType: "POOLED" | "CONTRACTED_GUARANTEED" | "FREE_SALE";
  contractedUnits: number; // For CONTRACTED_GUARANTEED channels
  releaseDays: number; // Cut-off days before arrival when unsold contracted units return to pool
  stopSellOverride: boolean;
  manualOverrideUnits?: number | null;
}

export interface ChannelPublicationState {
  propertyId: string;
  connectionId: string;
  channelName: string;
  roomTypeId: string;
  date: string;
  publishedAvailable: number;
  internalCalculatedAvailable: number;
  publishedVersion: number;
  latestInternalVersion: number;
  lastAcknowledgedAt: string;
  reconciliationState: "IN_SYNC" | "STALE" | "DISCREPANCY" | "STOP_SELL_PENDING";
}

export interface AllocationCalculationResult {
  roomTypeId: string;
  date: string;
  totalCapacity: number;
  unallocatedPoolRemaining: number;
  channelAllocations: {
    connectionId: string;
    channelName: string;
    availableToSell: number;
    stopSell: boolean;
    allotmentType: string;
    notes: string;
  }[];
  isOverbooked: boolean;
  deficitUnits: number;
}

/**
 * Calculates deterministic channel allocations for a room type on a given stay date.
 * Enforces safety buffers and guarantees contractual allotments without double-counting pooled rooms.
 */
export function calculateMasterInventoryAllocation(
  policy: InventoryAllocationPolicy,
  bookedCount: number,
  daysToArrival: number,
  date: string
): AllocationCalculationResult {
  if (policy.isPropertyClosed) {
    return {
      roomTypeId: policy.roomTypeId,
      date,
      totalCapacity: policy.totalPhysicalCapacity,
      unallocatedPoolRemaining: 0,
      channelAllocations: policy.channelAllotments.map((ch) => ({
        connectionId: ch.connectionId,
        channelName: ch.channelName,
        availableToSell: 0,
        stopSell: true,
        allotmentType: ch.allotmentType,
        notes: "Property closed on this date",
      })),
      isOverbooked: false,
      deficitUnits: 0,
    };
  }

  // Deduct physical commitments and holds
  const totalBlocked =
    policy.maintenanceBlocked + policy.groupBlocks + policy.tentativeHolds;
  const netPhysicalAvailable = Math.max(
    0,
    policy.totalPhysicalCapacity - (bookedCount + totalBlocked)
  );

  // Apply Safety Buffer (protects direct walk-ins when availability gets scarce)
  const availableForOtaDistribution = Math.max(
    0,
    netPhysicalAvailable - policy.safetyBuffer
  );

  // 1. Calculate Guaranteed Contractual Allotments first
  let guaranteedClaimed = 0;
  const channelResults: AllocationCalculationResult["channelAllocations"] = [];

  for (const ch of policy.channelAllotments) {
    if (ch.stopSellOverride) {
      channelResults.push({
        connectionId: ch.connectionId,
        channelName: ch.channelName,
        availableToSell: 0,
        stopSell: true,
        allotmentType: ch.allotmentType,
        notes: "Manual stop-sell active",
      });
      continue;
    }

    if (ch.allotmentType === "CONTRACTED_GUARANTEED") {
      // If within release cut-off days, unbooked contracted allotment returns to shared pool
      const isPastReleaseCutoff = daysToArrival <= ch.releaseDays;
      const allotmentUnits = isPastReleaseCutoff ? 0 : ch.contractedUnits;

      const units = Math.min(availableForOtaDistribution, allotmentUnits);
      guaranteedClaimed += units;

      channelResults.push({
        connectionId: ch.connectionId,
        channelName: ch.channelName,
        availableToSell: units,
        stopSell: units === 0,
        allotmentType: ch.allotmentType,
        notes: isPastReleaseCutoff
          ? `Cut-off reached (${ch.releaseDays}d); inventory released to pool`
          : `Guaranteed contracted allotment (${units} units)`,
      });
    }
  }

  // 2. Remaining inventory goes to POOLED and FREE_SALE channels
  const remainingForPool = Math.max(
    0,
    availableForOtaDistribution - guaranteedClaimed
  );

  for (const ch of policy.channelAllotments) {
    if (ch.stopSellOverride || ch.allotmentType === "CONTRACTED_GUARANTEED") {
      continue;
    }

    let units = remainingForPool;
    if (ch.manualOverrideUnits != null && ch.manualOverrideUnits >= 0) {
      units = Math.min(remainingForPool, ch.manualOverrideUnits);
    }

    channelResults.push({
      connectionId: ch.connectionId,
      channelName: ch.channelName,
      availableToSell: units,
      stopSell: units === 0,
      allotmentType: ch.allotmentType,
      notes:
        ch.allotmentType === "FREE_SALE"
          ? "Free-sale channel accessing shared pool"
          : `Pooled inventory (${units} units remaining)`,
    });
  }

  const deficit =
    bookedCount + totalBlocked > policy.totalPhysicalCapacity
      ? bookedCount + totalBlocked - policy.totalPhysicalCapacity
      : 0;

  return {
    roomTypeId: policy.roomTypeId,
    date,
    totalCapacity: policy.totalPhysicalCapacity,
    unallocatedPoolRemaining: remainingForPool,
    channelAllocations: channelResults,
    isOverbooked: deficit > 0,
    deficitUnits: deficit,
  };
}

/**
 * Compares current published channel inventory against internal canonical state.
 * Flags stale states and discrepancies for the Channel Inventory Comparison dashboard.
 */
export function auditChannelPublicationDiscrepancies(
  publishedStates: ChannelPublicationState[]
): {
  totalAudited: number;
  inSyncCount: number;
  staleCount: number;
  discrepancies: ChannelPublicationState[];
} {
  let inSyncCount = 0;
  let staleCount = 0;
  const discrepancies: ChannelPublicationState[] = [];

  for (const p of publishedStates) {
    const isVersionStale = p.latestInternalVersion > p.publishedVersion;
    const isCountMismatched =
      p.publishedAvailable !== p.internalCalculatedAvailable;

    if (!isVersionStale && !isCountMismatched) {
      inSyncCount++;
      p.reconciliationState = "IN_SYNC";
    } else if (isCountMismatched) {
      p.reconciliationState = "DISCREPANCY";
      discrepancies.push(p);
    } else {
      staleCount++;
      p.reconciliationState = "STALE";
      discrepancies.push(p);
    }
  }

  return {
    totalAudited: publishedStates.length,
    inSyncCount,
    staleCount,
    discrepancies,
  };
}
