import { Router } from 'express';
import adminRoutes from './admin.routes.js';
import aiRoutes from './ai.routes.js';
import authRoutes from './auth.routes.js';
import bookingRoutes from './booking.routes.js';
import couponRoutes from './coupon.routes.js';
import gymRoutes from './gym.routes.js';
import orderRoutes from './order.routes.js';
import planRoutes from './plan.routes.js';
import productRoutes from './product.routes.js';
import sellerRoutes from './seller.routes.js';
import subscriptionRoutes from './subscription.routes.js';
import trainerRoutes from './trainer.routes.js';

const router = Router();

router.get('/health', (_req, res) => res.json({ status: 'ok' }));

router.use('/auth', authRoutes);
router.use('/gyms', gymRoutes);
router.use('/trainers', trainerRoutes);
router.use('/sellers', sellerRoutes);
router.use('/products', productRoutes);
router.use('/plans', planRoutes);
router.use('/subscriptions', subscriptionRoutes);
router.use('/orders', orderRoutes);
router.use('/coupons', couponRoutes);
router.use('/bookings', bookingRoutes);
router.use('/admin', adminRoutes);
router.use('/ai', aiRoutes);

export default router;
