// AI HOTEL OS - PHASE 5
// Promotions & Coupons Domain Service
// Integer minor units (cents / paise) for all monetary values

export interface PromotionCoupon {
  id: string;
  organization_id: string;
  property_id?: string | null;
  code: string;
  description: string;
  discount_type: 'PERCENTAGE' | 'FIXED_AMOUNT';
  discount_value: number; // minor units if FIXED_AMOUNT, percentage integer (e.g. 15 for 15%) if PERCENTAGE
  currency: string;
  starts_at: string;
  expires_at: string;
  max_uses: number;
  times_used: number;
  reserved_count: number;
  min_booking_amount: number;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export interface CouponValidationResult {
  valid: boolean;
  coupon?: PromotionCoupon;
  discountAmount: number; // in minor units
  finalAmount: number; // in minor units
  rejectionReason?: string;
}

export class PromotionsService {
  private static coupons = new Map<string, PromotionCoupon>();

  public static createCoupon(params: {
    organizationId: string;
    propertyId?: string | null;
    code: string;
    description: string;
    discountType: 'PERCENTAGE' | 'FIXED_AMOUNT';
    discountValue: number;
    currency?: string;
    startsAt: string;
    expiresAt: string;
    maxUses?: number;
    minBookingAmount?: number;
  }): PromotionCoupon {
    const id = `cpn_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`;
    const now = new Date().toISOString();
    const coupon: PromotionCoupon = {
      id,
      organization_id: params.organizationId,
      property_id: params.propertyId || null,
      code: params.code.trim().toUpperCase(),
      description: params.description,
      discount_type: params.discountType,
      discount_value: params.discountValue,
      currency: params.currency || 'USD',
      starts_at: params.startsAt,
      expires_at: params.expiresAt,
      max_uses: params.maxUses ?? 1000,
      times_used: 0,
      reserved_count: 0,
      min_booking_amount: params.minBookingAmount ?? 0,
      is_active: true,
      created_at: now,
      updated_at: now,
    };

    this.coupons.set(id, coupon);
    return coupon;
  }

  public static getCoupon(id: string): PromotionCoupon | undefined {
    return this.coupons.get(id);
  }

  public static findByCode(code: string, organizationId: string): PromotionCoupon | undefined {
    const normalized = code.trim().toUpperCase();
    for (const c of this.coupons.values()) {
      if (c.organization_id === organizationId && c.code === normalized && c.is_active) {
        return c;
      }
    }
    return undefined;
  }

  public static validateCoupon(
    code: string,
    organizationId: string,
    bookingAmount: number, // in minor units
    propertyId?: string
  ): CouponValidationResult {
    const coupon = this.findByCode(code, organizationId);
    if (!coupon) {
      return { valid: false, discountAmount: 0, finalAmount: bookingAmount, rejectionReason: 'Invalid coupon code' };
    }

    if (!coupon.is_active) {
      return { valid: false, coupon, discountAmount: 0, finalAmount: bookingAmount, rejectionReason: 'Coupon is inactive' };
    }

    const now = new Date();
    if (now < new Date(coupon.starts_at)) {
      return { valid: false, coupon, discountAmount: 0, finalAmount: bookingAmount, rejectionReason: 'Promotion has not started yet' };
    }

    if (now > new Date(coupon.expires_at)) {
      return { valid: false, coupon, discountAmount: 0, finalAmount: bookingAmount, rejectionReason: 'Coupon code has expired' };
    }

    if (coupon.property_id && propertyId && coupon.property_id !== propertyId) {
      return { valid: false, coupon, discountAmount: 0, finalAmount: bookingAmount, rejectionReason: 'Coupon not applicable for this property' };
    }

    if (coupon.times_used + coupon.reserved_count >= coupon.max_uses) {
      return { valid: false, coupon, discountAmount: 0, finalAmount: bookingAmount, rejectionReason: 'Maximum coupon redemptions reached' };
    }

    if (bookingAmount < coupon.min_booking_amount) {
      return {
        valid: false,
        coupon,
        discountAmount: 0,
        finalAmount: bookingAmount,
        rejectionReason: `Minimum booking value of ${(coupon.min_booking_amount / 100).toFixed(2)} required`,
      };
    }

    let discount = 0;
    if (coupon.discount_type === 'PERCENTAGE') {
      discount = Math.round((bookingAmount * coupon.discount_value) / 100);
    } else {
      discount = Math.min(coupon.discount_value, bookingAmount);
    }

    const finalAmount = Math.max(0, bookingAmount - discount);

    return {
      valid: true,
      coupon,
      discountAmount: discount,
      finalAmount,
    };
  }

  public static reserveCoupon(couponId: string): boolean {
    const coupon = this.coupons.get(couponId);
    if (!coupon || !coupon.is_active) return false;
    if (coupon.times_used + coupon.reserved_count >= coupon.max_uses) return false;

    coupon.reserved_count += 1;
    coupon.updated_at = new Date().toISOString();
    return true;
  }

  public static releaseCouponReservation(couponId: string): void {
    const coupon = this.coupons.get(couponId);
    if (!coupon) return;
    if (coupon.reserved_count > 0) {
      coupon.reserved_count -= 1;
      coupon.updated_at = new Date().toISOString();
    }
  }

  public static recordUsage(couponId: string): boolean {
    const coupon = this.coupons.get(couponId);
    if (!coupon) return false;

    if (coupon.reserved_count > 0) {
      coupon.reserved_count -= 1;
    }
    coupon.times_used += 1;
    coupon.updated_at = new Date().toISOString();
    return true;
  }

  public static listCoupons(organizationId: string): PromotionCoupon[] {
    return Array.from(this.coupons.values()).filter(c => c.organization_id === organizationId);
  }

  public static clear(): void {
    this.coupons.clear();
  }
}
