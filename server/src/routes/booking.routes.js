import { Router } from 'express';
import * as bookings from '../controllers/booking.controller.js';
import { requireRole } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { bookingStatusSchema, createBookingSchema, reviewSchema } from '../validators/commerce.validator.js';

const router = Router();

router.post('/', requireRole('customer'), validate(createBookingSchema), bookings.createBooking);
router.get('/mine', requireRole('customer'), bookings.listMyBookings);
router.get('/trainer', requireRole('trainer'), bookings.listTrainerBookings);
router.patch('/:id/status', requireRole('customer', 'trainer'), validate(bookingStatusSchema), bookings.updateBookingStatus);
router.post('/:id/review', requireRole('customer'), validate(reviewSchema), bookings.reviewBooking);

export default router;
