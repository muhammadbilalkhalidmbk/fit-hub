import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { Coupon } from '../../src/models/Coupon.js';
import { calculateOrderTotals } from '../../src/services/pricing.js';
import { ApiError } from '../../src/utils/ApiError.js';
import { PostconditionError, PreconditionError } from '../../src/utils/contracts.js';

const line = (price, quantity) => ({ price, quantity });
const coupon = (overrides = {}) => new Coupon({ code: 'TEST', discountPercentage: 10, ...overrides });

describe('calculateOrderTotals', () => {
  describe('valid input partitions', () => {
    it('adds up price x quantity and applies no discount without a coupon', () => {
      const totals = calculateOrderTotals([line(1000, 2), line(500, 1)]);
      assert.deepEqual(totals, { subtotal: 2500, discount: 0, total: 2500 });
    });

    it('applies a percentage coupon', () => {
      const totals = calculateOrderTotals([line(1000, 2), line(500, 1)], coupon());
      assert.deepEqual(totals, { subtotal: 2500, discount: 250, total: 2250 });
    });

    it('caps the discount at maxDiscountAmount', () => {
      const totals = calculateOrderTotals([line(2500, 1)], coupon({ discountPercentage: 25, maxDiscountAmount: 400 }));
      assert.equal(totals.discount, 400);
      assert.equal(totals.total, 2100);
    });

    it('rounds the discount to whole rupees', () => {
      const totals = calculateOrderTotals([line(999, 1)], coupon({ discountPercentage: 15 }));
      assert.equal(totals.discount, 150); // 149.85 rounds up
    });
  });

  describe('boundary values', () => {
    it('accepts a subtotal exactly equal to the coupon minimum', () => {
      const totals = calculateOrderTotals([line(1000, 1)], coupon({ minOrderAmount: 1000 }));
      assert.equal(totals.discount, 100);
    });

    it('rejects a subtotal one rupee below the coupon minimum', () => {
      assert.throws(() => calculateOrderTotals([line(999, 1)], coupon({ minOrderAmount: 1000 })), ApiError);
    });

    it('allows a 100% coupon, giving a total of zero', () => {
      const totals = calculateOrderTotals([line(800, 1)], coupon({ discountPercentage: 100 }));
      assert.equal(totals.total, 0);
    });

    it('accepts a free item (price 0) next to a paid one', () => {
      assert.equal(calculateOrderTotals([line(0, 3), line(100, 1)]).subtotal, 100);
    });
  });

  describe('invalid coupon partitions', () => {
    it('rejects an inactive coupon', () => {
      assert.throws(() => calculateOrderTotals([line(100, 1)], coupon({ isActive: false })), /no longer active/);
    });

    it('rejects an expired coupon', () => {
      const expired = coupon({ validUntil: new Date(Date.now() - 1000) });
      assert.throws(() => calculateOrderTotals([line(100, 1)], expired), /expired/);
    });

    it('rejects a coupon that has used up its limit', () => {
      const used = coupon({ usageLimit: 5, usedCount: 5 });
      assert.throws(() => calculateOrderTotals([line(100, 1)], used), /usage limit/);
    });
  });

  describe('preconditions', () => {
    it('rejects an empty cart', () => {
      assert.throws(() => calculateOrderTotals([]), PreconditionError);
    });

    it('rejects a quantity below one', () => {
      assert.throws(() => calculateOrderTotals([line(100, 0)]), PreconditionError);
    });

    it('rejects a negative price', () => {
      assert.throws(() => calculateOrderTotals([line(-1, 1)]), PreconditionError);
    });
  });

  describe('postconditions', () => {
    const brokenCoupon = (discount) => ({ assertUsable() {}, calculateDiscount: () => discount });

    it('refuses a discount larger than the subtotal', () => {
      assert.throws(() => calculateOrderTotals([line(100, 1)], brokenCoupon(500)), PostconditionError);
    });

    it('refuses a negative discount', () => {
      assert.throws(() => calculateOrderTotals([line(100, 1)], brokenCoupon(-5)), PostconditionError);
    });
  });
});
