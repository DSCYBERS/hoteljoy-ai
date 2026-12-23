// AI Hotel OS — Shared Domain Types, Constants & Business Logic

export enum RoleName {
  SUPER_ADMIN = 'SUPER_ADMIN',
  ORGANIZATION_OWNER = 'ORGANIZATION_OWNER',
  GENERAL_MANAGER = 'GENERAL_MANAGER',
  FRONT_DESK = 'FRONT_DESK',
  RESERVATIONS_MANAGER = 'RESERVATIONS_MANAGER',
  REVENUE_MANAGER = 'REVENUE_MANAGER',
  HOUSEKEEPING_SUPERVISOR = 'HOUSEKEEPING_SUPERVISOR',
  HOUSEKEEPING_STAFF = 'HOUSEKEEPING_STAFF',
  ACCOUNTANT = 'ACCOUNTANT',
  GUEST = 'GUEST',
}

export enum RoomCleanliness {
  CLEAN = 'CLEAN',
  DIRTY = 'DIRTY',
  IN_PROGRESS = 'IN_PROGRESS',
  INSPECTED = 'INSPECTED',
}

export enum RoomOccupancyStatus {
  AVAILABLE = 'AVAILABLE',
  OCCUPIED = 'OCCUPIED',
  OUT_OF_ORDER = 'OUT_OF_ORDER',
  MAINTENANCE = 'MAINTENANCE',
}

export enum ReservationState {
  DRAFT = 'DRAFT',
  HELD = 'HELD',
  CONFIRMED = 'CONFIRMED',
  CHECKED_IN = 'CHECKED_IN',
  CHECKED_OUT = 'CHECKED_OUT',
  CANCELLED = 'CANCELLED',
  NO_SHOW = 'NO_SHOW',
}

export enum ChannelStatus {
  DISCONNECTED = 'DISCONNECTED',
  CONNECTING = 'CONNECTING',
  SANDBOX = 'SANDBOX',
  LIVE = 'LIVE',
  ERROR = 'ERROR',
}

// ----------------------------------------------------
// FINANCIAL ARITHMETIC UTILITIES (Integer Minor Units)
// ----------------------------------------------------

/**
 * Formats integer cents/paise into formatted currency string.
 * Example: formatMinorUnits(150000, 'INR') -> "₹1,500.00"
 */
export function formatMinorUnits(amountCents: bigint | number, currency = 'INR'): string {
  const numeric = typeof amountCents === 'bigint' ? Number(amountCents) : amountCents;
  const major = numeric / 100;
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: currency.toUpperCase(),
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(major);
}

/**
 * Calculates GST based on Indian hospitality slab:
 * - Room rate <= ₹1,000: 0%
 * - Room rate ₹1,001 to ₹7,500: 12%
 * - Room rate > ₹7,500: 18%
 */
export function calculateHospitalityGst(nightlyRateCents: bigint | number): {
  taxRatePercent: number;
  taxAmountCents: bigint;
  totalWithTaxCents: bigint;
} {
  const rate = typeof nightlyRateCents === 'bigint' ? nightlyRateCents : BigInt(Math.round(nightlyRateCents));
  const rateInRupees = Number(rate) / 100;

  let taxPercent = 12;
  if (rateInRupees <= 1000) {
    taxPercent = 0;
  } else if (rateInRupees > 7500) {
    taxPercent = 18;
  }

  const taxAmountCents = (rate * BigInt(taxPercent)) / 100n;
  const totalWithTaxCents = rate + taxAmountCents;

  return {
    taxRatePercent: taxPercent,
    taxAmountCents,
    totalWithTaxCents,
  };
}

/**
 * Computes stay nights count (checkout date is exclusive).
 */
export function calculateNights(checkIn: Date | string, checkOut: Date | string): number {
  const start = new Date(checkIn);
  const end = new Date(checkOut);
  const diffTime = end.getTime() - start.getTime();
  const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
  return diffDays > 0 ? diffDays : 0;
}
