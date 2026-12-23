// Channel Reconciliation & Rate Parity Engine
// Compares internal PMS canonical state against external published rates and allocations.
import type { PublicRate, RatePush } from "./connector-types";

export interface ParityMismatch {
  roomCode: string;
  date: string;
  directPrice: number;
  channelPrice: number;
  difference: number;
  isViolation: boolean; // Direct price must be <= channel price to maintain direct price advantage
  severity: "LOW" | "MEDIUM" | "HIGH";
}

export interface InventoryDiscrepancy {
  roomCode: string;
  date: string;
  pmsAvailable: number;
  channelPublished: number;
  difference: number;
  riskOfOverbooking: boolean;
}

export interface RateParityResult {
  isParityViolation: boolean;
  deltaPct: number;
  severity: "NONE" | "LOW" | "MEDIUM" | "CRITICAL";
  recommendation: string;
}

/**
 * Checks rate parity between direct price and an external OTA storefront price.
 */
export function checkSingleRateParity(
  directPrice: number,
  channelPrice: number,
  channelName = "OTA",
  tolerancePercent = 0.02
): RateParityResult {
  const deltaPct = directPrice > 0 ? Math.round(((channelPrice - directPrice) / directPrice) * 100) : 0;
  const isViolation = channelPrice < directPrice * (1 - tolerancePercent);

  if (!isViolation) {
    return {
      isParityViolation: false,
      deltaPct,
      severity: "NONE",
      recommendation: `${channelName} maintains healthy rate parity.`,
    };
  }

  const severity = deltaPct <= -10 ? "CRITICAL" : deltaPct <= -5 ? "MEDIUM" : "LOW";
  return {
    isParityViolation: true,
    deltaPct,
    severity,
    recommendation: `${channelName} is undercutting our direct rate by ${Math.abs(deltaPct)}%. Increase OTA markup or push updated rate plan to restore parity advantage.`,
  };
}

/**
 * Reconciles published OTA rates against Direct PMS Rates to enforce parity.
 * Supports batch array reconciliation or single price comparison.
 */
export function checkRateParity(
  directPriceOrRates: number | RatePush[],
  channelPriceOrRates: number | PublicRate[],
  channelNameOrTolerance: string | number = "Channel",
  tolerancePercent = 0.02
): any {
  if (typeof directPriceOrRates === "number" && typeof channelPriceOrRates === "number") {
    const channelName = typeof channelNameOrTolerance === "string" ? channelNameOrTolerance : "OTA";
    const tol = typeof channelNameOrTolerance === "number" ? channelNameOrTolerance : tolerancePercent;
    return checkSingleRateParity(directPriceOrRates, channelPriceOrRates, channelName, tol);
  }

  const directRates = directPriceOrRates as RatePush[];
  const channelRates = (channelPriceOrRates as PublicRate[]) || [];
  const tolerance = typeof channelNameOrTolerance === "number" ? channelNameOrTolerance : tolerancePercent;

  const channelMap = new Map<string, number>();
  for (const c of channelRates) {
    channelMap.set(`${c.external_room_code}_${c.for_date}`, c.price);
  }

  const mismatches: ParityMismatch[] = [];

  for (const d of directRates) {
    const key = `${d.external_room_code}_${d.for_date}`;
    const channelPrice = channelMap.get(key);

    if (channelPrice !== undefined) {
      const diff = channelPrice - d.price;
      const isViolation = channelPrice < d.price * (1 - tolerance);

      if (isViolation || Math.abs(diff) > 50) {
        let severity: "LOW" | "MEDIUM" | "HIGH" = "LOW";
        const percentDrop = (d.price - channelPrice) / d.price;
        if (percentDrop > 0.15) severity = "HIGH";
        else if (percentDrop > 0.05) severity = "MEDIUM";

        mismatches.push({
          roomCode: d.external_room_code,
          date: d.for_date,
          directPrice: d.price,
          channelPrice,
          difference: diff,
          isViolation,
          severity,
        });
      }
    }
  }

  return mismatches;
}

/**
 * Reconciles PMS inventory count against external channel published inventory.
 */
export function auditInventoryDiscrepancy(
  pmsAvailable: number,
  channelPublished: number,
  roomCode: string,
  date: string
): InventoryDiscrepancy | null {
  const diff = channelPublished - pmsAvailable;
  if (diff === 0) return null;

  return {
    roomCode,
    date,
    pmsAvailable,
    channelPublished,
    difference: diff,
    riskOfOverbooking: channelPublished > pmsAvailable,
  };
}
