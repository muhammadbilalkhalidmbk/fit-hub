import mongoose from 'mongoose';
import { PAYMENT_METHODS, SUBSCRIPTION_STATUS } from '../config/constants.js';

/**
 * A customer's membership. Flow: customer pays manually and uploads a receipt
 * (status "pending") -> admin reviews it -> "active" (with dates) or "rejected".
 */
const subscriptionSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    plan: { type: mongoose.Schema.Types.ObjectId, ref: 'Plan', required: true },
    // Copy of the plan at purchase time, so later plan edits don't rewrite history.
    planSnapshot: {
      name: { type: String, required: true },
      price: { type: Number, required: true },
      durationMonths: { type: Number, required: true },
    },
    status: { type: String, enum: SUBSCRIPTION_STATUS, default: 'pending' },
    paymentMethod: { type: String, enum: PAYMENT_METHODS, required: true },
    transactionId: { type: String, trim: true, required: true },
    receipt: { type: String, required: true }, // filename inside uploads/receipts
    startDate: { type: Date, default: null },
    endDate: { type: Date, default: null },
    reviewedAt: { type: Date, default: null },
    rejectionReason: { type: String, trim: true, default: '' },
  },
  { timestamps: true, optimisticConcurrency: true },
);

subscriptionSchema.index({ user: 1, status: 1 });

/** The membership currently giving the user access (if any). */
subscriptionSchema.statics.findCurrent = function findCurrent(userId) {
  return this.findOne({ user: userId, status: 'active', endDate: { $gt: new Date() } })
    .sort({ endDate: -1 });
};

subscriptionSchema.set('toJSON', {
  virtuals: true,
  transform: (_doc, ret) => {
    delete ret.receipt; // never leak the private file name; use the receipt endpoint
    delete ret.__v;
    return ret;
  },
});

subscriptionSchema.virtual('isCurrent').get(function isCurrent() {
  return this.status === 'active' && this.endDate > new Date();
});

export const Subscription = mongoose.model('Subscription', subscriptionSchema);
