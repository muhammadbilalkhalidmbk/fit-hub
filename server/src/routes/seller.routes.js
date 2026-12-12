import { Router } from 'express';
import * as sellers from '../controllers/seller.controller.js';
import { requireRole } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { approvalSchema, sellerProfileSchema } from '../validators/catalog.validator.js';

const router = Router();

router.get('/me/stats', requireRole('seller'), sellers.getMySellerStats);
router.patch('/me', requireRole('seller'), validate(sellerProfileSchema), sellers.updateMySeller);

router.get('/', requireRole('admin'), sellers.listSellers);
router.patch('/:id/approval', requireRole('admin'), validate(approvalSchema), sellers.setSellerApproval);

export default router;
