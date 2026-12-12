import { Router } from 'express';
import * as gyms from '../controllers/gym.controller.js';
import { requireRole } from '../middleware/auth.js';
import { uploadImage } from '../middleware/upload.js';
import { validate } from '../middleware/validate.js';
import { gymSchema, gymUpdateSchema } from '../validators/catalog.validator.js';

const router = Router();
const adminOnly = requireRole('admin');

router.get('/', gyms.listGyms);
router.get('/cities', gyms.listCities);
router.get('/:id', gyms.getGym);

router.post('/', adminOnly, uploadImage, validate(gymSchema), gyms.createGym);
router.patch('/:id', adminOnly, uploadImage, validate(gymUpdateSchema), gyms.updateGym);
router.delete('/:id', adminOnly, gyms.deleteGym);

export default router;
