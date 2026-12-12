import { Router } from 'express';
import * as subscriptions from '../controllers/subscription.controller.js';
import { requireAuth, requireRole } from '../middleware/auth.js';
import { uploadReceipt } from '../middleware/upload.js';
import { validate } from '../middleware/validate.js';
import { rejectSchema, subscribeSchema } from '../validators/commerce.validator.js';

const router = Router();
const adminOnly = requireRole('admin');

router.post('/', requireRole('customer'), uploadReceipt, validate(subscribeSchema), subscriptions.createSubscription);
router.get('/mine', requireRole('customer'), subscriptions.listMySubscriptions);
router.get('/:id/receipt', requireAuth, subscriptions.getReceipt);

router.get('/', adminOnly, subscriptions.listSubscriptions);
router.patch('/:id/approve', adminOnly, subscriptions.approveSubscription);
router.patch('/:id/reject', adminOnly, validate(rejectSchema), subscriptions.rejectSubscription);

export default router;
