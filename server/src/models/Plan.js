import mongoose from 'mongoose';

/** A membership plan customers can subscribe to (e.g. Monthly, 6-Month, Yearly). */
const planSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true, maxlength: 60 },
    durationMonths: { type: Number, required: true, min: 1, max: 36 },
    price: { type: Number, required: true, min: 0 },
    description: { type: String, trim: true, default: '' },
    features: { type: [String], default: [] },
    isPopular: { type: Boolean, default: false },
    isActive: { type: Boolean, default: true },
  },
  { timestamps: true },
);

export const Plan = mongoose.model('Plan', planSchema);
