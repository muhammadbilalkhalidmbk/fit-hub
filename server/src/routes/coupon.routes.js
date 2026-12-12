import { Router } from 'express';
import * as coupons from '../controllers/coupon.controller.js';
import { requireRole } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { couponSchema, couponUpdateSchema, validateCouponSchema } from '../validators/commerce.validator.js';

const router = Router();
const adminOnly = requireRole('admin');

router.post('/validate', requireRole('customer'), validate(validateCouponSchema), coupons.validateCoupon);

router.get('/', adminOnly, coupons.listCoupons);
router.post('/', adminOnly, validate(couponSchema), coupons.createCoupon);
router.patch('/:id', adminOnly, validate(couponUpdateSchema), coupons.updateCoupon);
router.delete('/:id', adminOnly, coupons.deleteCoupon);

export default router;
