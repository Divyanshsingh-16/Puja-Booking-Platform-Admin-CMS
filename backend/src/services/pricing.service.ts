export interface CouponLike {
  discountType: 'percent' | 'fixed';
  value: number;
  maxDiscount?: number;
  minAmount?: number;
  validFrom?: Date | null;
  validTo?: Date | null;
  usageLimit?: number;
  usedCount?: number;
  perUserLimit?: number;
  isActive?: boolean;
}

export interface PricingInput {
  pujaPrice: number;
  pujaAdvanceAmount?: number;
  advancePercentage?: number;
  paymentMode: 'advance' | 'full';
  coupon?: CouponLike | null;
}

export interface PricingResult {
  pujaPrice: number;
  couponDiscount: number;
  totalAmount: number;
  advanceAmount: number;
  payableNow: number;
  balanceAmount: number;
  paymentMode: 'advance' | 'full';
}

/** Pure pricing calculation shared by booking creation and the booking review UI. */
export function calculatePricing(input: PricingInput): PricingResult {
  const pujaPrice = Math.max(0, Math.round(input.pujaPrice));
  let couponDiscount = 0;

  if (input.coupon) {
    const minAmount = input.coupon.minAmount ?? 0;
    if (pujaPrice >= minAmount) {
      if (input.coupon.discountType === 'percent') {
        couponDiscount = Math.floor((pujaPrice * input.coupon.value) / 100);
        if ((input.coupon.maxDiscount ?? 0) > 0) {
          couponDiscount = Math.min(couponDiscount, input.coupon.maxDiscount as number);
        }
      } else {
        couponDiscount = Math.min(input.coupon.value, pujaPrice);
      }
    }
  }

  const totalAmount = Math.max(0, pujaPrice - couponDiscount);

  let advanceAmount: number;
  if ((input.pujaAdvanceAmount ?? 0) > 0) {
    advanceAmount = Math.min(input.pujaAdvanceAmount as number, totalAmount);
  } else {
    const pct = Math.min(100, Math.max(0, input.advancePercentage ?? 30));
    advanceAmount = Math.ceil((totalAmount * pct) / 100);
  }

  const payableNow = input.paymentMode === 'full' ? totalAmount : advanceAmount;

  return {
    pujaPrice,
    couponDiscount,
    totalAmount,
    advanceAmount,
    payableNow,
    balanceAmount: Math.max(0, totalAmount - payableNow),
    paymentMode: input.paymentMode,
  };
}

export type CouponCheck =
  | { valid: true }
  | { valid: false; reason: 'inactive' | 'not_started' | 'expired' | 'usage_limit_reached' | 'min_amount' };

/** Validates coupon constraints that do not depend on the puja price. */
export function checkCoupon(coupon: CouponLike, now = new Date()): CouponCheck {
  if (coupon.isActive === false) return { valid: false, reason: 'inactive' };
  if (coupon.validFrom && coupon.validFrom > now) return { valid: false, reason: 'not_started' };
  if (coupon.validTo && coupon.validTo < now) return { valid: false, reason: 'expired' };
  if ((coupon.usageLimit ?? 0) > 0 && (coupon.usedCount ?? 0) >= (coupon.usageLimit as number)) {
    return { valid: false, reason: 'usage_limit_reached' };
  }
  return { valid: true };
}

/** Converts rupees (the platform's storage unit) to the paise Razorpay expects. */
export function rupeesToPaise(amount: number): number {
  return Math.round(amount * 100);
}
