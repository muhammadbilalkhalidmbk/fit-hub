import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { Coupon } from '../../src/models/Coupon.js';
import { ApiError } from '../../src/utils/ApiError.js';
import { PreconditionError } from '../../src/utils/contracts.js';

const make = (fields = {}) => new Coupon({ code: 'save20', discountPercentage: 20, ...fields });

describe('Coupon model', () => {
  describe('calculateDiscount', () => {
    it('takes a percentage and rounds to whole rupees', () => {
      assert.equal(make().calculateDiscount(1234), 247); // 246.8
    });

    it('returns zero for an empty amount', () => {
      assert.equal(make().calculateDiscount(0), 0);
    });

    it('applies the cap only when the raw discount is above it', () => {
      const coupon = make({ discountPercentage: 25, maxDiscountAmount: 500 });
      assert.equal(coupon.calculateDiscount(1000), 250);
      assert.equal(coupon.calculateDiscount(4000), 500);
    });

    it('enforces the precondition on negative amounts', () => {
      assert.throws(() => make().calculateDiscount(-1), PreconditionError);
    });
  });

  describe('assertUsable', () => {
    it('accepts a fresh coupon', () => {
      assert.doesNotThrow(() => make().assertUsable(100));
    });

    it('rejects an inactive coupon', () => {
      assert.throws(() => make({ isActive: false }).assertUsable(100), /no longer active/);
    });

    it('rejects an expired coupon but accepts one that expires later today', () => {
      assert.throws(() => make({ validUntil: new Date(Date.now() - 1) }).assertUsable(100), /expired/);
      assert.doesNotThrow(() => make({ validUntil: new Date(Date.now() + 60_000) }).assertUsable(100));
    });

    it('rejects a coupon at its usage limit but not one below it', () => {
      assert.throws(() => make({ usageLimit: 3, usedCount: 3 }).assertUsable(100), /usage limit/);
      assert.doesNotThrow(() => make({ usageLimit: 3, usedCount: 2 }).assertUsable(100));
    });

    it('checks the minimum order amount at the boundary', () => {
      const coupon = make({ minOrderAmount: 500 });
      assert.throws(() => coupon.assertUsable(499), ApiError);
      assert.doesNotThrow(() => coupon.assertUsable(500));
    });

    it('reports the failure as a 400 error', () => {
      try {
        make({ isActive: false }).assertUsable(1);
        assert.fail('should have thrown');
      } catch (error) {
        assert.equal(error.statusCode, 400);
      }
    });
  });

  describe('schema validation', () => {
    it('upper-cases the code', () => assert.equal(make().code, 'SAVE20'));

    it('rejects discounts outside 1..100', () => {
      for (const bad of [0, 101]) {
        const error = make({ discountPercentage: bad }).validateSync();
        assert.ok(error?.errors.discountPercentage, `${bad} should be invalid`);
      }
      assert.equal(make({ discountPercentage: 100 }).validateSync(), undefined);
    });
  });
});
