import { Router } from 'express';
import * as admin from '../controllers/admin.controller.js';
import { requireRole } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { userStatusSchema } from '../validators/commerce.validator.js';

const router = Router();

router.use(requireRole('admin'));

router.get('/stats', admin.getStats);
router.get('/export/orders', admin.exportOrders);
router.get('/customers', admin.listCustomers);
router.get('/customers/:id', admin.getCustomer);
router.patch('/users/:id/status', validate(userStatusSchema), admin.setUserStatus);

export default router;
