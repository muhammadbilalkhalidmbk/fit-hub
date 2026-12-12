import { Router } from 'express';
import * as trainers from '../controllers/trainer.controller.js';
import { requireRole } from '../middleware/auth.js';
import { uploadImage } from '../middleware/upload.js';
import { validate } from '../middleware/validate.js';
import { approvalSchema, trainerListQuery, trainerProfileSchema } from '../validators/catalog.validator.js';

const router = Router();

router.get('/', validate(trainerListQuery, 'query'), trainers.listTrainers);
router.patch('/me', requireRole('trainer'), uploadImage, validate(trainerProfileSchema), trainers.updateMyProfile);
router.get('/:id', trainers.getTrainer);

router.patch('/:id/approval', requireRole('admin'), validate(approvalSchema), trainers.setTrainerApproval);
router.delete('/:id', requireRole('admin'), trainers.deleteTrainer);

export default router;
