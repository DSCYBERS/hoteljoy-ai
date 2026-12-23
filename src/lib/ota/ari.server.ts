// Canonical ARI Engine (Availability, Rates, Inventory)
// Source of truth for real-time inventory calculation and outbound channel distribution
import type { InventoryPush, RatePush } from "./connector-types";

export interface RoomAvailabilityState {
  roomTypeId: string;
  roomTypeCode: string;
  date: string;
  totalCapacity: number;
  bookedCount: number;
  blockedCount: number;
  availableCount: number;
  isStopSell: boolean;
  isClosedToArrival: boolean;
}

export interface RatePlanState {
  roomTypeId: string;
  ratePlanId: string;
  externalRoomCode: string;
  externalRatePlanCode: string;
  date: string;
  basePrice: number;
  finalPrice: number;
  minStay: number;
  maxStay?: number | null;
}

/**
 * Computes canonical available room units for a given date range.
 * Formula: available = totalCapacity - (bookedCount + blockedCount)
 */
export function computeCanonicalAvailability(
  totalRooms: number,
  activeBookings: number,
  maintenanceBlocks: number,
  manualHold = 0
): number {
  const remaining = totalRooms - (activeBookings + maintenanceBlocks + manualHold);
  return Math.max(0, remaining);
}

/**
 * Calculates channel-specific availability taking into account physical availability,
 * channel allocation cap, and manual stop-sell overrides.
 */
export function calculateChannelInventory(
  totalRooms: number,
  bookedCount: number,
  blockedCount: number,
  channelAllocationCap: number,
  stopSellOverride = false
): { available: number; stopSell: boolean } {
  if (stopSellOverride) {
    return { available: 0, stopSell: true };
  }
  const physicalRemaining = Math.max(0, totalRooms - (bookedCount + blockedCount));
  const channelAvailable = Math.min(physicalRemaining, channelAllocationCap);
  return {
    available: channelAvailable,
    stopSell: channelAvailable === 0,
  };
}

/**
 * Calculates channel rate with markup percentage and optional GST tax calculation.
 */
export function calculateChannelRate(
  basePrice: number,
  markupPct = 0,
  gstPct = 12,
  pricesIncludeTax = false
): { netRate: number; taxAmount: number; grossRate: number } {
  const markedUp = Math.round(basePrice * (1 + markupPct / 100));
  const tax = Math.round(markedUp * (gstPct / 100));
  const gross = pricesIncludeTax ? markedUp + tax : markedUp;
  return {
    netRate: markedUp,
    taxAmount: tax,
    grossRate: gross,
  };
}

/**
 * Formats inventory records into standardized OTA distribution payloads.
 */
export function buildInventoryPushBatch(
  states: RoomAvailabilityState[]
): InventoryPush[] {
  return states.map((s) => ({
    external_room_code: s.roomTypeCode,
    for_date: s.date,
    available: s.availableCount,
    stop_sell: s.isStopSell || s.availableCount === 0,
    closed_to_arrival: s.isClosedToArrival,
  }));
}

/**
 * Formats rate plans into standardized OTA rate push payloads.
 */
export function buildRatePushBatch(
  rates: RatePlanState[]
): RatePush[] {
  return rates.map((r) => ({
    external_room_code: r.externalRoomCode,
    external_rate_plan_code: r.externalRatePlanCode,
    for_date: r.date,
    price: r.finalPrice,
    min_stay: r.minStay > 1 ? r.minStay : null,
    max_stay: r.maxStay ?? null,
  }));
}
