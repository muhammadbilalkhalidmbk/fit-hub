import { Router } from 'express';
import * as orders from '../controllers/order.controller.js';
import { requireRole } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { createOrderSchema, orderStatusSchema } from '../validators/commerce.validator.js';

const router = Router();

router.post('/', requireRole('customer'), validate(createOrderSchema), orders.createOrder);
router.get('/mine', requireRole('customer'), orders.listMyOrders);
router.patch('/:id/cancel', requireRole('customer'), orders.cancelMyOrder);

router.get('/seller', requireRole('seller'), orders.listSellerOrders);
router.get('/', requireRole('admin'), orders.listAllOrders);
router.patch('/:id/status', requireRole('seller', 'admin'), validate(orderStatusSchema), orders.updateOrderStatus);

export default router;
