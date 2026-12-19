import { describe, expect, it } from 'vitest';
import { calculatePricing, checkCoupon, rupeesToPaise } from '../src/services/pricing.service';

describe('calculatePricing', () => {
  it('computes a percentage advance', () => {
    const result = calculatePricing({ pujaPrice: 1000, advancePercentage: 30, paymentMode: 'advance' });
    expect(result.totalAmount).toBe(1000);
    expect(result.advanceAmount).toBe(300);
    expect(result.payableNow).toBe(300);
    expect(result.balanceAmount).toBe(700);
  });

  it('uses the puja advance amount when configured', () => {
    const result = calculatePricing({ pujaPrice: 5000, pujaAdvanceAmount: 1200, paymentMode: 'advance' });
    expect(result.advanceAmount).toBe(1200);
    expect(result.balanceAmount).toBe(3800);
  });

  it('caps the advance at the total', () => {
    const result = calculatePricing({ pujaPrice: 500, pujaAdvanceAmount: 900, paymentMode: 'advance' });
    expect(result.advanceAmount).toBe(500);
    expect(result.balanceAmount).toBe(0);
  });

  it('applies a full payment', () => {
    const result = calculatePricing({ pujaPrice: 800, paymentMode: 'full' });
    expect(result.payableNow).toBe(800);
    expect(result.balanceAmount).toBe(0);
  });

  it('applies a percentage coupon with a cap', () => {
    const result = calculatePricing({
      pujaPrice: 10_000,
      paymentMode: 'full',
      coupon: { discountType: 'percent', value: 20, maxDiscount: 1500 },
    });
    expect(result.couponDiscount).toBe(1500);
    expect(result.totalAmount).toBe(8500);
  });

  it('applies a fixed coupon without exceeding the price', () => {
    const result = calculatePricing({
      pujaPrice: 300,
      paymentMode: 'full',
      coupon: { discountType: 'fixed', value: 500 },
    });
    expect(result.couponDiscount).toBe(300);
    expect(result.totalAmount).toBe(0);
  });

  it('ignores a coupon below its minimum amount', () => {
    const result = calculatePricing({
      pujaPrice: 400,
      paymentMode: 'full',
      coupon: { discountType: 'fixed', value: 100, minAmount: 1000 },
    });
    expect(result.couponDiscount).toBe(0);
  });

  it('never returns negative amounts', () => {
    const result = calculatePricing({ pujaPrice: -50, paymentMode: 'advance' });
    expect(result.pujaPrice).toBe(0);
    expect(result.totalAmount).toBe(0);
  });
});

describe('checkCoupon', () => {
  const now = new Date('2026-06-01T00:00:00Z');

  it('accepts a valid coupon', () => {
    expect(checkCoupon({ discountType: 'percent', value: 10, isActive: true }, now)).toEqual({ valid: true });
  });

  it('rejects inactive coupons', () => {
    expect(checkCoupon({ discountType: 'percent', value: 10, isActive: false }, now)).toEqual({
      valid: false,
      reason: 'inactive',
    });
  });

  it('rejects expired coupons', () => {
    expect(
      checkCoupon({ discountType: 'percent', value: 10, validTo: new Date('2026-01-01') }, now),
    ).toEqual({ valid: false, reason: 'expired' });
  });

  it('rejects coupons that have reached their usage limit', () => {
    expect(
      checkCoupon({ discountType: 'percent', value: 10, usageLimit: 5, usedCount: 5 }, now),
    ).toEqual({ valid: false, reason: 'usage_limit_reached' });
  });

  it('rejects coupons that are not yet active', () => {
    expect(
      checkCoupon({ discountType: 'percent', value: 10, validFrom: new Date('2026-12-01') }, now),
    ).toEqual({ valid: false, reason: 'not_started' });
  });
});

describe('rupeesToPaise', () => {
  it('converts rupees to integer paise', () => {
    expect(rupeesToPaise(499.99)).toBe(49999);
    expect(rupeesToPaise(1)).toBe(100);
  });
});
