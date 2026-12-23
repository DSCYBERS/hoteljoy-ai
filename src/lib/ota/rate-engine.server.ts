// Advanced Rate Management Engine — Phase 2.1
// Deterministic pricing rule calculation, meal plans, derived rates, restrictions, and simulation trace.

export type MealPlanCode = "EP" | "CP" | "MAP" | "AP";

export interface RateCalculationInput {
  propertyId: string;
  roomTypeId: string;
  channelId: string;
  stayDate: string; // YYYY-MM-DD
  lengthOfStay: number;
  daysInAdvance: number;
  adultsCount: number;
  childrenAges: number[]; // e.g. [2, 7, 14]
  mealPlan: MealPlanCode;
  isMobileDevice?: boolean;
  isMember?: boolean;
}

export interface PricingRule {
  id: string;
  version: number;
  name: string;
  ruleKind:
    | "ROOM_DIFFERENTIAL"
    | "SEASONAL"
    | "WEEKEND"
    | "OCCUPANCY_TIER"
    | "MEAL_PLAN"
    | "DERIVED_PLAN"
    | "CHANNEL_MARKUP"
    | "MOBILE_ONLY"
    | "PROMOTIONAL"
    | "MANUAL_OVERRIDE";
  priority: number; // 1 (highest) to 100
  effectiveFrom: string;
  effectiveTo: string;
  adjustmentType: "PERCENT" | "FIXED_AMOUNT" | "SET_PRICE";
  adjustmentValue: number;
  minStay?: number;
  maxStay?: number;
  closedToArrival?: boolean;
  closedToDeparture?: boolean;
  minAdvanceBookingDays?: number;
  maxAdvanceBookingDays?: number;
  approved: boolean;
}

export interface RateCalculationTrace {
  step: string;
  ruleName: string;
  appliedAdjustment: string;
  resultingPrice: number;
}

export interface RateCalculationOutput {
  baseRoomRate: number;
  netRoomRate: number;
  occupancySurcharge: number;
  childSurcharge: number;
  mealPlanSurcharge: number;
  channelMarkup: number;
  discountsApplied: number;
  finalPriceBeforeTax: number;
  gstAmount: number;
  finalGrossPrice: number;
  restrictions: {
    minStay: number;
    maxStay: number | null;
    closedToArrival: boolean;
    closedToDeparture: boolean;
    leadTimeAllowed: boolean;
    isBookable: boolean;
    restrictionReason?: string;
  };
  calculationTrace: RateCalculationTrace[];
}

const MEAL_PLAN_RATES_INR: Record<MealPlanCode, number> = {
  EP: 0, // European Plan (Room only)
  CP: 450, // Continental Plan (Breakfast per adult)
  MAP: 1100, // Modified American Plan (Breakfast + Dinner)
  AP: 1800, // American Plan (All meals)
};

/**
 * Executes deterministic rate calculation across all pricing tiers, child brackets,
 * meal plans, channel markups, and stay restrictions.
 */
export function simulateRateCalculation(
  input: RateCalculationInput,
  baseRate: number,
  rules: PricingRule[],
  gstPercent = 12
): RateCalculationOutput {
  const trace: RateCalculationTrace[] = [];
  let currentPrice = baseRate;

  trace.push({
    step: "1. BASE_PRICE",
    ruleName: "Base Room Rate",
    appliedAdjustment: `₹${baseRate}`,
    resultingPrice: currentPrice,
  });

  // Sort approved rules by deterministic priority
  const activeRules = rules
    .filter((r) => r.approved)
    .sort((a, b) => a.priority - b.priority);

  // 1. Seasonal / Weekend adjustments
  const stayDateObj = new Date(input.stayDate);
  const dayOfWeek = stayDateObj.getDay();
  const isWeekend = dayOfWeek === 0 || dayOfWeek === 6;

  for (const rule of activeRules) {
    if (rule.ruleKind === "WEEKEND" && isWeekend) {
      if (rule.adjustmentType === "PERCENT") {
        currentPrice += Math.round(baseRate * (rule.adjustmentValue / 100));
      } else {
        currentPrice += rule.adjustmentValue;
      }
      trace.push({
        step: "2. WEEKEND_SURCHARGE",
        ruleName: rule.name,
        appliedAdjustment: `${rule.adjustmentValue > 0 ? "+" : ""}${rule.adjustmentValue}%`,
        resultingPrice: currentPrice,
      });
    }
  }

  // 2. Extra Occupancy pricing (base includes 2 adults)
  let occupancySurcharge = 0;
  if (input.adultsCount > 2) {
    const extraAdults = input.adultsCount - 2;
    // Standard extra adult surcharge: 30% of base rate per adult
    occupancySurcharge = Math.round(extraAdults * (baseRate * 0.3));
    currentPrice += occupancySurcharge;
    trace.push({
      step: "3. EXTRA_ADULT_OCCUPANCY",
      ruleName: "Extra Adult Policy",
      appliedAdjustment: `+₹${occupancySurcharge} for ${extraAdults} extra adult(s)`,
      resultingPrice: currentPrice,
    });
  }

  // 3. Child age brackets (Infant 0-2: free, Child 3-11: 15% rate, Teen 12+: 25% rate)
  let childSurcharge = 0;
  for (const age of input.childrenAges) {
    if (age <= 2) {
      // Infant: free cot/crib
      continue;
    } else if (age <= 11) {
      const charge = Math.round(baseRate * 0.15);
      childSurcharge += charge;
      currentPrice += charge;
    } else {
      const charge = Math.round(baseRate * 0.25);
      childSurcharge += charge;
      currentPrice += charge;
    }
  }
  if (childSurcharge > 0) {
    trace.push({
      step: "4. CHILD_AGE_SURCHARGES",
      ruleName: "Child Age Brackets Policy",
      appliedAdjustment: `+₹${childSurcharge} for ${input.childrenAges.length} children`,
      resultingPrice: currentPrice,
    });
  }

  // 4. Meal Plan supplements (per adult)
  const mealRatePerPerson = MEAL_PLAN_RATES_INR[input.mealPlan] || 0;
  const mealPlanSurcharge = mealRatePerPerson * input.adultsCount;
  if (mealPlanSurcharge > 0) {
    currentPrice += mealPlanSurcharge;
    trace.push({
      step: "5. MEAL_PLAN",
      ruleName: `${input.mealPlan} Supplement`,
      appliedAdjustment: `+₹${mealPlanSurcharge} (${input.adultsCount} adults @ ₹${mealRatePerPerson})`,
      resultingPrice: currentPrice,
    });
  }

  // 5. Channel-specific markup (e.g. +15% on high-commission channels)
  let channelMarkup = 0;
  for (const rule of activeRules) {
    if (rule.ruleKind === "CHANNEL_MARKUP") {
      channelMarkup = Math.round(currentPrice * (rule.adjustmentValue / 100));
      currentPrice += channelMarkup;
      trace.push({
        step: "6. CHANNEL_MARKUP",
        ruleName: rule.name,
        appliedAdjustment: `+${rule.adjustmentValue}% (₹${channelMarkup})`,
        resultingPrice: currentPrice,
      });
      break;
    }
  }

  // 6. Targeted discounts (Mobile-only / Member)
  let discountsApplied = 0;
  if (input.isMobileDevice) {
    const mobileRule = activeRules.find((r) => r.ruleKind === "MOBILE_ONLY");
    if (mobileRule) {
      const discount = Math.round(currentPrice * (Math.abs(mobileRule.adjustmentValue) / 100));
      discountsApplied += discount;
      currentPrice -= discount;
      trace.push({
        step: "7. MOBILE_PROMOTION",
        ruleName: mobileRule.name,
        appliedAdjustment: `-${Math.abs(mobileRule.adjustmentValue)}% (-₹${discount})`,
        resultingPrice: currentPrice,
      });
    }
  }

  // 7. Evaluate Restrictions
  let minStay = 1;
  let maxStay: number | null = null;
  let closedToArrival = false;
  let closedToDeparture = false;
  let isBookable = true;
  let restrictionReason: string | undefined;

  for (const rule of activeRules) {
    if (rule.minStay && rule.minStay > minStay) minStay = rule.minStay;
    if (rule.maxStay && (maxStay === null || rule.maxStay < maxStay)) maxStay = rule.maxStay;
    if (rule.closedToArrival) closedToArrival = true;
    if (rule.closedToDeparture) closedToDeparture = true;

    if (rule.minAdvanceBookingDays && input.daysInAdvance < rule.minAdvanceBookingDays) {
      isBookable = false;
      restrictionReason = `Requires min ${rule.minAdvanceBookingDays} days advance booking.`;
    }
  }

  if (input.lengthOfStay < minStay) {
    isBookable = false;
    restrictionReason = `Minimum stay requirement is ${minStay} nights (requested ${input.lengthOfStay}).`;
  }
  if (maxStay !== null && input.lengthOfStay > maxStay) {
    isBookable = false;
    restrictionReason = `Maximum stay limit is ${maxStay} nights (requested ${input.lengthOfStay}).`;
  }

  // Calculate GST
  const finalPriceBeforeTax = currentPrice;
  const gstAmount = Math.round(finalPriceBeforeTax * (gstPercent / 100));
  const finalGrossPrice = finalPriceBeforeTax + gstAmount;

  trace.push({
    step: "8. TAX_AND_TOTAL",
    ruleName: `GST (${gstPercent}%)`,
    appliedAdjustment: `+₹${gstAmount}`,
    resultingPrice: finalGrossPrice,
  });

  return {
    baseRoomRate: baseRate,
    netRoomRate: baseRate,
    occupancySurcharge,
    childSurcharge,
    mealPlanSurcharge,
    channelMarkup,
    discountsApplied,
    finalPriceBeforeTax,
    gstAmount,
    finalGrossPrice,
    restrictions: {
      minStay,
      maxStay,
      closedToArrival,
      closedToDeparture,
      leadTimeAllowed: isBookable,
      isBookable,
      restrictionReason,
    },
    calculationTrace: trace,
  };
}
