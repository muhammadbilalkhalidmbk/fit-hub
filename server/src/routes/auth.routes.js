import { Router } from 'express';
import rateLimit from 'express-rate-limit';
import * as auth from '../controllers/auth.controller.js';
import { requireAuth } from '../middleware/auth.js';
import { uploadImage } from '../middleware/upload.js';
import { validate } from '../middleware/validate.js';
import {
  changePasswordSchema,
  loginSchema,
  registerCustomerSchema,
  registerSellerSchema,
  registerTrainerSchema,
  updateProfileSchema,
} from '../validators/auth.validator.js';

const router = Router();

// Slow down password guessing and sign-up spam.
const authLimiter = rateLimit({ windowMs: 15 * 60 * 1000, limit: 30, standardHeaders: true, legacyHeaders: false });

router.post('/register', authLimiter, validate(registerCustomerSchema), auth.registerCustomer);
router.post('/register/trainer', authLimiter, uploadImage, validate(registerTrainerSchema), auth.registerTrainer);
router.post('/register/seller', authLimiter, validate(registerSellerSchema), auth.registerSeller);
router.post('/login', authLimiter, validate(loginSchema), auth.login);
router.post('/logout', auth.logout);

router.get('/me', requireAuth, auth.getMe);
router.patch('/me', requireAuth, validate(updateProfileSchema), auth.updateMe);
router.patch('/password', requireAuth, validate(changePasswordSchema), auth.changePassword);

export default router;
