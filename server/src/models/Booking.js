import mongoose from 'mongoose';
import { BOOKING_STATUS, SESSION_MODES } from '../config/constants.js';

/** A training session a customer books with a trainer. */
const bookingSchema = new mongoose.Schema(
  {
    customer: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    trainer: { type: mongoose.Schema.Types.ObjectId, ref: 'Trainer', required: true },
    sessionDate: { type: Date, required: true },
    sessionEnd: { type: Date, required: true },
    durationHours: { type: Number, required: true, min: 1, max: 4 },
    mode: { type: String, enum: SESSION_MODES, required: true },
    hourlyRate: { type: Number, required: true },
    totalCost: { type: Number, required: true },
    notes: { type: String, trim: true, default: '' },
    status: { type: String, enum: BOOKING_STATUS, default: 'pending' },
    isReviewed: { type: Boolean, default: false },
  },
  { timestamps: true, optimisticConcurrency: true },
);

bookingSchema.index({ trainer: 1, sessionDate: 1 });
bookingSchema.index({ customer: 1, sessionDate: -1 });

export const Booking = mongoose.model('Booking', bookingSchema);
