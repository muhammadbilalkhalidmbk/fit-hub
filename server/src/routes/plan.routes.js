import { Router } from 'express';
import * as plans from '../controllers/plan.controller.js';
import { requireRole } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { planSchema, planUpdateSchema } from '../validators/catalog.validator.js';

const router = Router();
const adminOnly = requireRole('admin');

router.get('/', plans.listPlans);
router.get('/:id', plans.getPlan);

router.post('/', adminOnly, validate(planSchema), plans.createPlan);
router.patch('/:id', adminOnly, validate(planUpdateSchema), plans.updatePlan);
router.delete('/:id', adminOnly, plans.deletePlan);

export default router;
