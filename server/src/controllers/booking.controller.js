import { Booking } from '../models/Booking.js';
import { Review } from '../models/Review.js';
import { Subscription } from '../models/Subscription.js';
import { Trainer } from '../models/Trainer.js';
import { User } from '../models/User.js';
import { ApiError } from '../utils/ApiError.js';
import { withLock } from '../utils/lock.js';

const HOUR = 60 * 60 * 1000;
const MAX_DAYS_AHEAD = 90;

/** A trainer who is approved and whose account is active, or a 404. */
async function findBookableTrainer(trainerId) {
  const trainer = await Trainer.findOne({ _id: trainerId, isApproved: true });
  if (!trainer || !(await User.exists({ _id: trainer.user, isActive: true }))) {
    throw ApiError.notFound('This trainer is not available for booking');
  }
  return trainer;
}

/** A session must start at least an hour from now and at most MAX_DAYS_AHEAD days away. */
function assertBookableTime(start) {
  const now = Date.now();
  if (start.getTime() < now + HOUR) {
    throw ApiError.badRequest('Please choose a time at least 1 hour from now', { sessionDate: 'Too soon' });
  }
  if (start.getTime() > now + MAX_DAYS_AHEAD * 24 * HOUR) {
    throw ApiError.badRequest(`Sessions can be booked up to ${MAX_DAYS_AHEAD} days ahead`, { sessionDate: 'Too far ahead' });
  }
}

function assertModeOffered(trainer, mode) {
  if (trainer.availability !== 'both' && trainer.availability !== mode) {
    throw ApiError.badRequest(`This trainer only offers ${trainer.availability} sessions`, { mode: 'Not offered' });
  }
}

/** Checks for an overlapping session and creates the booking, one request at a time per trainer. */
function createIfSlotFree(trainer, slot) {
  return withLock(`trainer:${trainer._id}`, async () => {
    const clash = await Booking.exists({
      trainer: trainer._id,
      status: { $in: ['pending', 'confirmed'] },
      sessionDate: { $lt: slot.end },
      sessionEnd: { $gt: slot.start },
    });
    if (clash) throw ApiError.conflict('The trainer is already booked at that time. Please pick another slot.');

    return Booking.create({
      customer: slot.customerId,
      trainer: trainer._id,
      sessionDate: slot.start,
      sessionEnd: slot.end,
      durationHours: slot.durationHours,
      mode: slot.mode,
      hourlyRate: trainer.hourlyRate,
      totalCost: trainer.hourlyRate * slot.durationHours,
      notes: slot.notes,
    });
  });
}

/** POST /api/bookings (customer with an active membership) */
export async function createBooking(req, res) {
  const { trainer: trainerId, sessionDate, durationHours, mode, notes } = req.body;

  if (!(await Subscription.findCurrent(req.user._id))) {
    throw ApiError.forbidden('An active membership is required to book trainers');
  }

  const trainer = await findBookableTrainer(trainerId);
  const start = new Date(sessionDate);
  assertBookableTime(start);
  assertModeOffered(trainer, mode);

  const end = new Date(start.getTime() + durationHours * HOUR);
  const booking = await createIfSlotFree(trainer, { customerId: req.user._id, start, end, durationHours, mode, notes });
  res.status(201).json({ booking });
}

/** GET /api/bookings/mine (customer) */
export async function listMyBookings(req, res) {
  const bookings = await Booking.find({ customer: req.user._id })
    .populate({
      path: 'trainer',
      select: 'specialization image gym user',
      populate: [{ path: 'user', select: 'name' }, { path: 'gym', select: 'name city' }],
    })
    .sort({ sessionDate: -1 });
  res.json({ bookings });
}

/** GET /api/bookings/trainer (trainer) */
export async function listTrainerBookings(req, res) {
  const trainer = await Trainer.findOne({ user: req.user._id });
  if (!trainer) throw ApiError.notFound('Trainer profile not found');

  const bookings = await Booking.find({ trainer: trainer._id })
    .populate('customer', 'name email phone')
    .sort({ sessionDate: -1 });
  res.json({ bookings });
}

/** Which status changes each side of a booking is allowed to make. */
const ALLOWED = {
  customer: { pending: ['cancelled'], confirmed: ['cancelled'] },
  trainer: { pending: ['confirmed', 'declined'], confirmed: ['completed', 'cancelled'] },
};

/** PATCH /api/bookings/:id/status (customer or trainer involved in the booking) */
export async function updateBookingStatus(req, res) {
  const { status } = req.body;
  const booking = await Booking.findById(req.params.id);
  if (!booking) throw ApiError.notFound('Booking not found');

  let actor = null;
  if (req.user.role === 'customer' && booking.customer.equals(req.user._id)) actor = 'customer';
  if (req.user.role === 'trainer' && (await Trainer.exists({ _id: booking.trainer, user: req.user._id }))) {
    actor = 'trainer';
  }
  if (!actor) throw ApiError.forbidden();

  if (!ALLOWED[actor][booking.status]?.includes(status)) {
    throw ApiError.badRequest(`A ${booking.status} booking can't be marked as ${status}`);
  }
  if (status === 'completed' && booking.sessionDate > new Date()) {
    throw ApiError.badRequest("You can't complete a session that hasn't started yet");
  }
  if (actor === 'customer' && booking.sessionDate < new Date()) {
    throw ApiError.badRequest('Past sessions can no longer be cancelled');
  }

  booking.status = status;
  await booking.save();
  await booking.populate(actor === 'trainer' ? { path: 'customer', select: 'name email phone' } : {
    path: 'trainer',
    select: 'specialization image gym user',
    populate: [{ path: 'user', select: 'name' }, { path: 'gym', select: 'name city' }],
  });
  res.json({ booking });
}

/** POST /api/bookings/:id/review — one review per completed session. */
export async function reviewBooking(req, res) {
  const booking = await Booking.findOne({ _id: req.params.id, customer: req.user._id });
  if (!booking) throw ApiError.notFound('Booking not found');
  if (booking.status !== 'completed') throw ApiError.badRequest('You can review a session once it is completed');
  if (booking.isReviewed) throw ApiError.conflict('You have already reviewed this session');

  const review = await Review.create({
    trainer: booking.trainer,
    customer: req.user._id,
    booking: booking._id,
    rating: req.body.rating,
    comment: req.body.comment,
  });
  booking.isReviewed = true;
  await booking.save();
  res.status(201).json({ review });
}
